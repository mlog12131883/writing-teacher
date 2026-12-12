package com.english.writing_helper;

import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.junit.jupiter.api.*;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

class ReviewControllerTests {
    private HttpServer server;
    private ReviewController controller;
    private volatile String payload,auth;
    private final JsonMapper json=JsonMapper.builder().build();

    @BeforeEach void setup() throws Exception {
        server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        controller=new ReviewController("","model",URI.create("http://127.0.0.1:"+server.getAddress().getPort()));
    }
    @AfterEach void stop(){server.stop(0);}

    private void respond(int status,String body){
        server.createContext("/",exchange->{
            payload=new String(exchange.getRequestBody().readAllBytes(),StandardCharsets.UTF_8);
            auth=exchange.getRequestHeaders().getFirst("Authorization");
            byte[] bytes=body.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status,bytes.length);
            try(var out=exchange.getResponseBody()){out.write(bytes);}
        });
        server.start();
    }
    @Test void correctsWithEphemeralKey(){
        String result=json.writeValueAsString(new ReviewController.Feedback("She runs.","간결해요.",
            List.of(new ReviewController.Edit("run","runs","단수 주어예요.")),"다시 써 보세요."));
        respond(200,json.writeValueAsString(Map.of("status","completed","output",List.of(
            Map.of("type","message","content",List.of(Map.of("type","output_text","text",result)))))));
        var response=controller.review(new ReviewController.Draft("She run."),"test-token");
        assertEquals(200,response.getStatusCode().value());
        assertEquals("Bearer test-token",auth);
        assertFalse(payload.contains("test-token"));
        assertEquals("She run.",json.readTree(payload).path("input").asString());
        assertFalse(json.readTree(payload).path("store").asBoolean());
        var feedback=(ReviewController.Feedback)response.getBody();
        assertEquals("She runs.",feedback.revised());
        assertEquals(1,feedback.edits().size());
    }
    @Test void rejectsEmptyInputs(){
        assertEquals(400,controller.review(new ReviewController.Draft(" "),"token").getStatusCode().value());
        assertEquals(400,controller.review(new ReviewController.Draft("Hello"),"").getStatusCode().value());
    }
    @Test void hidesProviderErrors(){
        respond(401,"sensitive");
        var response=controller.review(new ReviewController.Draft("Hello"),"token");
        assertEquals(401,response.getStatusCode().value());
        assertFalse(response.toString().contains("sensitive"));
    }
    @Test void handlesIncomplete(){
        respond(200,"{\"status\":\"incomplete\"}");
        assertEquals(502,controller.review(new ReviewController.Draft("Hello"),"token").getStatusCode().value());
    }
}
