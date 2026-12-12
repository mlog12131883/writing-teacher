CREATE TABLE draft_version (
    article_id VARCHAR(30) NOT NULL REFERENCES article(id),
    revision BIGINT NOT NULL,
    draft TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    PRIMARY KEY (article_id,revision)
);
