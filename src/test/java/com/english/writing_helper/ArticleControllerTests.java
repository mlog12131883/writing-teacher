package com.english.writing_helper;

import java.io.IOException;
import java.util.List;
import java.util.Set;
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
    @Test void redrawReplacesEveryVisibleIdAndPrefersToday(){
        var day=java.time.LocalDate.of(2026,12,12);
        var pool=new java.util.ArrayList<ArticleController.Article>();
        for(int i=0;i<6;i++) pool.add(new ArticleController.Article(""+i,"20261212","Title "+i,"url"));
        for(int i=6;i<12;i++) pool.add(new ArticleController.Article(""+i,"20261206","Recent "+i,"url"));
        pool.add(new ArticleController.Article("old","20261205","Old","url"));
        pool.add(pool.getFirst());
        var first=ArticleController.draw(pool,day,Set.of(),List.of());
        assertEquals(5,first.size());
        assertTrue(first.stream().allMatch(a->a.date().equals("20261212")));
        var ids=new java.util.HashSet<String>();
        first.forEach(a->ids.add(a.id()));
        var next=ArticleController.draw(pool,day,ids,List.of());
        assertEquals(5,next.stream().distinct().count());
        assertEquals(1,next.stream().filter(a->a.date().equals("20261212")).count());
        assertTrue(next.stream().noneMatch(a->ids.contains(a.id()) || a.id().equals("old")));
        assertTrue(ArticleController.draw(first,day,ids,List.of()).isEmpty());
        var displayed=new java.util.HashSet<String>();
        next.forEach(a->displayed.add(a.id()));
        var third=ArticleController.draw(pool,day,displayed,List.of(ids));
        assertTrue(third.stream().noneMatch(a->displayed.contains(a.id())));
        assertEquals(2,third.stream().filter(a->!ids.contains(a.id())).count());
    }

    @Test void followsOnlyCanonicalEnglishLinksForRequestedId(){
        String url="https://www.donga.com/en/article/all/20261211/6497164/1";
        assertTrue(ArticleController.matchesArticle(url,"6497164"));
        assertFalse(ArticleController.matchesArticle(url,"123"));
        assertFalse(ArticleController.matchesArticle(url.replace("www.donga.com","example.org"),"6497164"));
    }
}
