package com.english.writing_helper;

import java.io.IOException;
import java.util.List;
import org.jsoup.Jsoup;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ArticleControllerTests {
    @Test void keepsOnlyDistinctEnglishHeadlines() {
        var doc = Jsoup.parse("""
            <a href="/en/article/all/20261211/123/1"><img></a>
            <a href="/en/article/all/20261211/123/1">First headline</a>
            <a href="/en/article/all/20261211/123/1">Teaser</a>
            <a href="https://example.org/en/article/all/20261211/1234/1">Other</a>
            <a href="/en/article/all/20261211/999/1">Op-ed</a>
            <a href="/en/article/all/20261211/999/1">Comment</a>
            """, "https://www.donga.com/en");
        var list = ArticleController.headlines(doc);
        assertEquals(1,list.size());
        assertEquals("First headline",list.getFirst().title());
    }

    @Test void extractsOnlyPlainParagraphs() throws IOException {
        var doc = Jsoup.parse("""
            <div id="article_text"><div class="photo_center">Caption</div><br>One &amp; two.<br><br>Next <b>line.</b><script>alert(1)</script><p>Last.</p></div>Related
            """);
        assertEquals(List.of("One & two.","Next line.","Last."),ArticleController.paragraphs(doc));
    }

    @Test void failsOnMissingText() {
        assertThrows(IOException.class,()->ArticleController.paragraphs(Jsoup.parse("<p>Missing</p>")));
    }
}
