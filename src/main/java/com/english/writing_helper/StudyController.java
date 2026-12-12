package com.english.writing_helper;

import java.util.*;
import org.springframework.web.bind.annotation.*;
import com.english.writing_helper.LearningStore.*;

@RestController
@RequestMapping("/api/study")
class StudyController {
    private final LearningStore store;
    StudyController(LearningStore store) { this.store=store; }

    @GetMapping
    List<Entry> history() { return store.history(); }

    @GetMapping("/{id}")
    Study read(@PathVariable String id) { return store.read(id); }

    @PutMapping(value="/{id}",consumes="application/json",headers="X-Writing-Helper=save")
    Map<String,Long> save(@PathVariable String id,@RequestBody Study study) {
        return Map.of("revision",store.save(id,study));
    }

    @GetMapping("/{id}/versions")
    List<Version> versions(@PathVariable String id) { return store.versions(id); }

    @GetMapping("/{id}/reviews")
    List<Review> reviews(@PathVariable String id) { return store.reviews(id); }
}
