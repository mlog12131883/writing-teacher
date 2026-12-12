package com.english.writing_helper;

import java.io.IOException;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Pattern;
import org.jsoup.Jsoup;
import org.jsoup.Connection;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@EnableScheduling
@RequestMapping("/api/articles")
public class ArticleController {
    record Article(String id, String date, String title, String url) {}
    record Edition(LocalDate day, List<Article> articles) {}
    private static final Pattern LINK = Pattern.compile(
        "https://www[.]donga[.]com/en/article/all/([0-9]{8})/([0-9]+)/1");
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private final LearningStore store;

    public ArticleController(LearningStore store) { this.store=store; }
    private Edition edition;
    private Instant retryAfter = Instant.MIN;
    // Remember IDs only, never cache the candidate feed for redraws.
    private final Deque<Set<String>> recentLists = new ArrayDeque<>();

    private static Connection connect(String url) {
        return Jsoup.connect(url).userAgent("WritingHelper/1.0").followRedirects(false)
            .header("Cache-Control","no-cache").timeout(10000).maxBodySize(2_000_000);
    }

    private static Document fetch(String url) throws IOException {
        return connect(url).get();
    }

    static List<Article> headlines(Document doc) {
        var ids = new HashSet<String>();
        var choices = new ArrayList<Article>();
        for (var anchor : doc.select("a[href]")) {
            var match = LINK.matcher(anchor.absUrl("href"));
            var title = anchor.text();
            if (!match.matches() || title.isBlank() || !ids.add(match.group(2))
                    || title.equals("Editorial") || title.equals("Op-ed")) continue;
            var article = new Article(match.group(2),match.group(1),title,match.group());
            choices.add(article);
        }
        return choices;
    }

    static List<Article> draw(List<Article> candidates,LocalDate day,Set<String> excluded,
                              Collection<Set<String>> recentLists) {
        String today=day.format(DateTimeFormatter.BASIC_ISO_DATE);
        String oldest=day.minusDays(6).format(DateTimeFormatter.BASIC_ISO_DATE);
        var sameDay=new ArrayList<Article>();
        var recent=new ArrayList<Article>();
        var ids=new HashSet<>(excluded);
        for (var item:candidates) {
            if (!ids.add(item.id())) continue;
            if (item.date().equals(today)) sameDay.add(item);
            else if (!excluded.isEmpty() && item.date().compareTo(oldest)>=0 && item.date().compareTo(today)<0)
                recent.add(item);
        }
        Collections.shuffle(sameDay);
        Collections.shuffle(recent);
        sameDay.addAll(recent);
        // Stable sorting keeps today first within each group of equally recent IDs.
        if (!excluded.isEmpty()) {
            var priority=new HashMap<String,Integer>();
            int rank=0;
            for (var batch:recentLists) {
                rank++;
                for (var id:batch) priority.put(id,rank);
            }
            sameDay.sort(Comparator.comparingInt(a->priority.getOrDefault(a.id(),0)));
        }
        return List.copyOf(sameDay.subList(0,Math.min(5,sameDay.size())));
    }
    static List<String> paragraphs(Document doc) throws IOException {
        var body = doc.selectFirst("#article_text");
        if (body == null) throw new IOException("Missing article container");
        body.select("script,style,iframe,aside,figure,.photo_center,.photo_left,.photo_right,.ad,ins.adsbygoogle").remove();
        for (Element block : body.select("p,div")) {
            if (block != body) block.before("\n").after("\n");
        }
        var lines = body.wholeText().lines().map(String::strip).filter(s -> !s.isEmpty()).toList();
        if (lines.isEmpty()) throw new IOException("Empty article");
        return lines;
    }

    @Scheduled(cron="0 0 6 * * *", zone="Asia/Seoul")
    public void refresh() { list(); }

    private Edition refreshFromSource(LocalDate day,Set<String> exclude) throws IOException {
        var source=headlines(fetch("https://www.donga.com/en"));
        if (source.isEmpty()) throw new IOException("Missing headline links");
        if (edition==null || !day.equals(edition.day())) recentLists.clear();
        var items=draw(source,day,exclude,recentLists);
        var next=new Edition(day,items);
        if (!items.isEmpty()) {
            store.storeEdition(next);
            if (!exclude.isEmpty()) {
                recentLists.addLast(Set.copyOf(exclude));
                if (recentLists.size()>5) recentLists.removeFirst();
            }
            edition=next;
        }
        return next;
    }

    @GetMapping
    public synchronized Edition list() {
        LocalDate day=LocalDate.now(SEOUL);
        if (edition==null) edition=store.latest();
        if (edition!=null && edition.day().equals(day)) return edition;
        if (!Instant.now().isBefore(retryAfter)) {
            try {
                return refreshFromSource(day,Set.of());
            } catch (IOException ex) {
                retryAfter=Instant.now().plusSeconds(300);
                LoggerFactory.getLogger(getClass()).warn("Cannot refresh headlines",ex);
            }
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
    }

    @PostMapping(value="/draw",headers="X-Writing-Helper=draw")
    public synchronized Edition redraw(@RequestParam(required=false) Set<String> exclude) {
        var visible=new HashSet<String>();
        if (exclude!=null) {
            if (exclude.size()>5 || exclude.stream().anyMatch(id->!id.matches("[0-9]{1,30}")))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            visible.addAll(exclude);
        } else {
            if (edition==null) edition=store.latest();
            if (edition!=null) for (var item:edition.articles()) visible.add(item.id());
        }
        try {
            // A user-initiated draw always makes a new upstream request.
            var next=refreshFromSource(LocalDate.now(SEOUL),visible);
            if (next.articles().isEmpty() && !visible.isEmpty())
                throw new ResponseStatusException(HttpStatus.CONFLICT,"No other articles");
            return next;
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Cannot refresh headlines",ex);
        }
    }

    static boolean matchesArticle(String url,String id) {
        if (url==null) return false;
        var match=LINK.matcher(url);
        return match.matches() && match.group(2).equals(id);
    }

    @GetMapping("/{id}/info")
    synchronized Article info(@PathVariable String id) {
        if (!id.matches("[1-9][0-9]{0,11}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var known=store.find(id);
        if (known.isPresent()) return known.get();
        try {
            String stamp=LocalDate.now(SEOUL).format(DateTimeFormatter.BASIC_ISO_DATE);
            var response=connect("https://www.donga.com/en/article/all/"+stamp+"/"+id+"/1")
                .ignoreHttpErrors(true).execute();
            if (Set.of(301,302,307,308).contains(response.statusCode())) {
                var location=response.header("Location");
                if (!matchesArticle(location,id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                response=connect(location).ignoreHttpErrors(true).execute();
            }
            if (response.statusCode()==404) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
            if (response.statusCode()!=200) throw new IOException("Article request failed");
            var doc=response.parse();
            var canonical=doc.select("link[rel=canonical]").attr("abs:href");
            var title=doc.select("meta[property=og:title]").attr("content").strip();
            if (!matchesArticle(canonical,id) || title.isBlank() || doc.selectFirst("#article_text")==null)
                throw new ResponseStatusException(HttpStatus.NOT_FOUND);
            var article=new Article(id,canonical.split("/")[6],title,canonical);
            store.importArticle(article,paragraphs(doc));
            return article;
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Article unavailable",ex);
        }
    }
    @GetMapping("/{id}")
    public synchronized List<String> read(@PathVariable String id) {
        var item=store.require(id);
        var saved=store.body(id);
        if (saved!=null) return saved;
        try {
            var lines=paragraphs(fetch(item.url()));
            store.saveBody(id,lines);
            return lines;
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Article unavailable",ex);
        }
    }
}
