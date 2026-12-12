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
    @Test void drawsOnlyTodayAndChangesSelectionIfPossible(){
        var day=java.time.LocalDate.of(2026,12,12);
        var pool=new java.util.ArrayList<ArticleController.Article>();
        pool.add(new ArticleController.Article("old","20261211","Old","url"));
        assertTrue(ArticleController.draw(pool,day,List.of()).isEmpty());
        for(int i=0;i<6;i++){
            pool.add(new ArticleController.Article(""+i,"20261212","Title "+i,"url"));
            var items=ArticleController.draw(pool,day,List.of());
            assertEquals(Math.min(i+1,5),items.size());
            assertTrue(items.stream().allMatch(a->a.date().equals("20261212")));
            assertEquals(items.size(),items.stream().distinct().count());
        }
        var previous=ArticleController.draw(pool,day,List.of());
        for(int i=0;i<20;i++){
            var next=ArticleController.draw(pool,day,previous);
            assertFalse(previous.containsAll(next));
            previous=next;
        }
    }
}
