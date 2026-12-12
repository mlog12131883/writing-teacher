CREATE TABLE article (
    id VARCHAR(30) PRIMARY KEY,
    article_day CHAR(8) NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    paragraphs TEXT
);
CREATE TABLE daily_pick (
    edition_day DATE NOT NULL,
    rank_no INTEGER NOT NULL,
    article_id VARCHAR(30) NOT NULL REFERENCES article(id),
    PRIMARY KEY (edition_day, rank_no),
    UNIQUE (edition_day, article_id)
);
CREATE TABLE study (
    article_id VARCHAR(30) PRIMARY KEY REFERENCES article(id),
    draft TEXT NOT NULL,
    marks TEXT NOT NULL,
    revision BIGINT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE TABLE feedback (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    article_id VARCHAR(30) NOT NULL REFERENCES article(id),
    original_text TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE INDEX feedback_article ON feedback (article_id, id DESC);
