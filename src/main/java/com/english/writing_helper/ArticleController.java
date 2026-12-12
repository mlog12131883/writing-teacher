package com.english.writing_helper;

import java.io.IOException;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Pattern;
import org.jsoup.Jsoup;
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

    private static Document fetch(String url) throws IOException {
        return Jsoup.connect(url).userAgent("WritingHelper/1.0").followRedirects(false)
            .timeout(10000).maxBodySize(2_000_000).get();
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

    static List<Article> draw(List<Article> candidates,LocalDate day,List<Article> previous) {
        String stamp=day.format(DateTimeFormatter.BASIC_ISO_DATE);
        var pool=new ArrayList<>(candidates.stream().filter(a->a.date().equals(stamp)).toList());
        Collections.shuffle(pool);
        int count=Math.min(5,pool.size());
        var selected=pool.subList(0,count);
        // A manual redraw should introduce a new headline when a spare exists.
        if (pool.size()>count && previous.containsAll(selected))
            Collections.swap(pool,count-1,count);
        else if (count>1 && selected.equals(previous))
            Collections.rotate(selected,1);
        return List.copyOf(selected);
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

    private LocalDate poolDay;
    private List<Article> candidates=List.of();

    @GetMapping
    public synchronized Edition list() {
        return edition(false);
    }

    @PostMapping(value="/draw",headers="X-Writing-Helper=draw")
    public synchronized Edition redraw() {
        return edition(true);
    }

    private Edition edition(boolean redraw) {
        LocalDate day=LocalDate.now(SEOUL);
        String stamp=day.format(DateTimeFormatter.BASIC_ISO_DATE);
        if (edition==null) edition=store.latest();
        boolean valid=edition!=null && edition.day().equals(day)
            && edition.articles().stream().allMatch(a->a.date().equals(stamp));
        if (!redraw && valid && edition.articles().size()==5) return edition;
        if (!day.equals(poolDay) && !Instant.now().isBefore(retryAfter)) {
            try {
                candidates=headlines(fetch("https://www.donga.com/en"));
                if (candidates.isEmpty()) throw new IOException("No headline links found");
                long count=candidates.stream().filter(a->a.date().equals(stamp)).count();
                if (count>=5) poolDay=day;
                else retryAfter=Instant.now().plusSeconds(300);
            } catch (IOException ex) {
                retryAfter=Instant.now().plusSeconds(300);
                LoggerFactory.getLogger(getClass()).warn("Cannot refresh headlines",ex);
                if (valid && !redraw) return edition;
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
            }
        }
        if (candidates.isEmpty()) {
            if (valid) return edition;
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        }
        var previous=valid ? edition.articles() : List.<Article>of();
        var items=draw(candidates,day,previous);
        if (items.isEmpty()) return valid ? edition : new Edition(day,List.of());
        if (!redraw && previous.size()>=items.size()) return edition;
        var next=new Edition(day,items);
        store.storeEdition(next);
        edition=next;
        return edition;
    }

    @GetMapping("/{id}/info")
    Article info(@PathVariable String id) { return store.require(id); }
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
