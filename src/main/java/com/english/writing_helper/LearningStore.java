package com.english.writing_helper;

import java.time.*;
import java.util.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.*;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import com.english.writing_helper.ArticleController.*;
import com.english.writing_helper.ReviewController.Feedback;

@Repository
class LearningStore {
    record Study(String draft, JsonNode marks, long revision) {}
    record Review(long id, Instant created, String original, Feedback feedback) {}
    record Entry(Article article, Instant updated, int reviews) {}
    private final JdbcTemplate db;
    private final JsonMapper json = JsonMapper.builder().build();
    private static final RowMapper<Article> ARTICLE = (rs,n) -> new Article(
        rs.getString("id"),rs.getString("article_day"),rs.getString("title"),rs.getString("url"));

    LearningStore(JdbcTemplate db) { this.db=db; }

    @Transactional
    public void storeEdition(Edition edition) {
        // Replace the selection only. All article bodies and study history remain intact.
        db.update("DELETE FROM daily_pick WHERE edition_day=?",edition.day());
        int rank=0;
        for (var item:edition.articles()) {
            if (find(item.id()).isEmpty())
                db.update("INSERT INTO article(id,article_day,title,url) VALUES(?,?,?,?)",
                    item.id(),item.date(),item.title(),item.url());
            db.update("INSERT INTO daily_pick(edition_day,rank_no,article_id) VALUES(?,?,?)",
                edition.day(),++rank,item.id());
        }
    }

    @Transactional
    public void importArticle(Article item,List<String> body) {
        db.update("INSERT INTO article(id,article_day,title,url,paragraphs) VALUES(?,?,?,?,?)",
            item.id(),item.date(),item.title(),item.url(),json.writeValueAsString(body));
    }

    Edition latest() {
        var date=db.queryForObject("SELECT MAX(edition_day) FROM daily_pick",LocalDate.class);
        if (date==null) return null;
        return new Edition(date,db.query("""
            SELECT a.* FROM daily_pick d JOIN article a ON a.id=d.article_id
            WHERE d.edition_day=? ORDER BY d.rank_no
            """,ARTICLE,date));
    }

    Optional<Article> find(String id) {
        return db.query("SELECT id,article_day,title,url FROM article WHERE id=?",ARTICLE,id).stream().findFirst();
    }

    Article require(String id) {
        return find(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    List<String> body(String id) {
        var raw=db.queryForObject("SELECT paragraphs FROM article WHERE id=?",String.class,id);
        return raw==null ? null : json.readValue(raw,new TypeReference<List<String>>(){});
    }

    void saveBody(String id,List<String> lines) {
        db.update("UPDATE article SET paragraphs=? WHERE id=?",json.writeValueAsString(lines),id);
    }

    Study read(String id) {
        require(id);
        return db.query("SELECT draft,marks,revision FROM study WHERE article_id=?",
            (rs,n)->new Study(rs.getString(1),json.readTree(rs.getString(2)),rs.getLong(3)),id)
            .stream().findFirst().orElseGet(()->new Study("",json.createObjectNode(),0));
    }

    record Version(Instant created,String draft) {}

    List<Version> versions(String id) {
        return db.query("SELECT created_at,draft FROM draft_version WHERE article_id=? ORDER BY revision DESC",
            (rs,n)->new Version(rs.getTimestamp(1).toInstant(),rs.getString(2)),id);
    }

    @Transactional
    public long save(String id, Study state) {
        var previous=read(id);
        if (state.revision()!=previous.revision()) throw new ResponseStatusException(HttpStatus.CONFLICT);
        long revision=update(id,state);
        if (!state.draft().isBlank() && !state.draft().equals(previous.draft()))
            db.update("INSERT INTO draft_version(article_id,revision,draft) VALUES(?,?,?)",
                id,revision,state.draft());
        return revision;
    }

    private long update(String id,Study state) {
        if (state.draft()==null || state.draft().length()>100000 || state.marks()==null ||
            !state.marks().isObject() || state.marks().size()>4 || state.revision()<0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String marks=json.writeValueAsString(state.marks());
        if (marks.length()>5_000_000) throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE);
        if (state.revision()==0) {
            try {
                db.update("INSERT INTO study(article_id,draft,marks,revision) VALUES(?,?,?,1)",id,state.draft(),marks);
                return 1;
            } catch (DuplicateKeyException conflict) {
                throw new ResponseStatusException(HttpStatus.CONFLICT);
            }
        }
        int rows=db.update("""
            UPDATE study SET draft=?,marks=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP
            WHERE article_id=? AND revision=?
            """,state.draft(),marks,id,state.revision());
        if (rows!=1) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return state.revision()+1;
    }

    void append(String id,String original,Feedback feedback) {
        db.update("INSERT INTO feedback(article_id,original_text,result_json) VALUES(?,?,?)",
            id,original,json.writeValueAsString(feedback));
    }

    List<Review> reviews(String id) {
        return db.query("SELECT * FROM feedback WHERE article_id=? ORDER BY id DESC",
            (rs,n)->new Review(rs.getLong("id"),rs.getTimestamp("created_at").toInstant(),
                rs.getString("original_text"),json.readValue(rs.getString("result_json"),Feedback.class)),id);
    }

    List<Entry> history() {
        return db.query("""
            SELECT a.id,a.article_day,a.title,a.url,MAX(h.changed) AS recent,SUM(h.reviews) AS total
            FROM article a JOIN (
                SELECT article_id,updated_at AS changed,0 AS reviews FROM study
                UNION ALL SELECT article_id,created_at,1 FROM feedback
            ) h ON h.article_id=a.id
            GROUP BY a.id,a.article_day,a.title,a.url ORDER BY recent DESC
            """,(rs,n)->new Entry(ARTICLE.mapRow(rs,n),rs.getTimestamp("recent").toInstant(),rs.getInt("total")));
    }
}
