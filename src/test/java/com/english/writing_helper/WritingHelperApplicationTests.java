package com.english.writing_helper;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;
import com.english.writing_helper.ArticleController.*;
import com.english.writing_helper.LearningStore.Study;

@SpringBootTest(properties="spring.datasource.url=jdbc:h2:mem:test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE")
@Transactional
class WritingHelperApplicationTests {
    @Autowired LearningStore store;

    @Test void restoreHistoryAfterEditionChange() {
        var article=new Article("11","20261211","One","https://www.donga.com/en/article/all/20261211/11/1");
        var day=LocalDate.of(2026,12,11);
        var edition=new Edition(day,List.of(article));
        store.storeEdition(edition);
        assertEquals(edition,store.latest());
        store.saveBody("11",List.of("First paragraph","Second paragraph"));
        var json=JsonMapper.builder().build();
        var marks=json.readTree("""
            {"inmywords:marks:11:42":{"runs":[[0,3,3]],"strokes":[{"anchor":1,"points":[[0,1],[2,3]]}]}}
            """);
        assertEquals(1,store.save("11",new Study("First",marks,0)));
        assertEquals(2,store.save("11",new Study("Second",marks,1)));
        assertEquals(3,store.save("11",new Study("Second",json.createObjectNode(),2)));
        assertEquals(2,store.versions("11").size());
        assertEquals("First",store.versions("11").getLast().draft());
        store.append("11","First",new ReviewController.Feedback("Corrected","잘했어요",List.of(),"힌트"));
        store.append("11","Second",new ReviewController.Feedback("New","좋아요",List.of(),"복습"));
        store.storeEdition(new Edition(day.plusDays(1),List.of(new Article("22","20261212","Two","url"))));
        assertEquals("22",store.latest().articles().getFirst().id());
        assertEquals("First paragraph",store.body("11").getFirst());
        assertEquals("Second",store.read("11").draft());
        assertEquals(2,store.history().getFirst().reviews());
        assertEquals("First",store.reviews("11").getLast().original());
        assertEquals("New",store.reviews("11").getFirst().feedback().revised());
        assertEquals(0,store.read("22").revision());
        assertEquals(409,assertThrows(ResponseStatusException.class,()->
            store.save("11",new Study("Stale",marks,1))).getStatusCode().value());
        assertEquals("Second",store.read("11").draft());
    }
}
