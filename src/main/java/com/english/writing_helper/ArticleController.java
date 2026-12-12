package com.english.writing_helper;

import java.io.IOException;
import java.time.*;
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
        var words = new HashSet<String>();
        var choices = new ArrayList<Article>();
        var reserve = new ArrayList<Article>();
        for (var anchor : doc.select("a[href]")) {
            var match = LINK.matcher(anchor.absUrl("href"));
            var title = anchor.text();
            if (!match.matches() || title.isBlank() || !ids.add(match.group(2))
                    || title.equals("Editorial") || title.equals("Op-ed")) continue;
            var article = new Article(match.group(2),match.group(1),title,match.group());
            var terms = Arrays.stream(title.toLowerCase(Locale.ROOT).split("[^a-z]+"))
                .filter(w -> w.length() >= 6).toList();
            if (terms.stream().anyMatch(words::contains)) reserve.add(article);
            else {
                choices.add(article);
                words.addAll(terms);
            }
        }
        if (choices.size() < 5) choices.addAll(reserve);
        var result = new ArrayList<Article>();
        int count = Math.min(5, choices.size());
        for (int i=0; i<count; i++) {
            int index = (int)Math.round(i * (choices.size()-1.0) / Math.max(1,count-1));
            result.add(choices.get(index));
        }
        return List.copyOf(result);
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

    @GetMapping
    public synchronized Edition list() {
        if (edition == null) edition=store.latest();
        var now = ZonedDateTime.now(SEOUL);
        var day = now.minusHours(6).toLocalDate();
        if ((edition == null || !edition.day().equals(day)) && !now.toInstant().isBefore(retryAfter)) {
            try {
                var items = headlines(fetch("https://www.donga.com/en"));
                if (items.isEmpty()) throw new IOException("No headlines found");
                var next = new Edition(day, items);
                store.storeEdition(next);
                edition = next;
            } catch (IOException ex) {
                retryAfter = Instant.now().plusSeconds(300);
                LoggerFactory.getLogger(getClass()).warn("Cannot refresh headlines",ex);
            }
        }
        if (edition == null) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        return edition;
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
