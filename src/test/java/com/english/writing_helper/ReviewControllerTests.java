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
        controller=new ReviewController("","model",URI.create("http://127.0.0.1:"+server.getAddress().getPort()),null);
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
    @Test void localModeDoesNotFallBackEvenWithKeys(){
        var offline=new LocalReviewer(){
            @Override boolean installed(){return false;}
        };
        var local=new ReviewController("server-key","model","local",offline);
        assertEquals("local",local.config().get("provider"));
        assertEquals(503,local.review(new ReviewController.Draft("She run."),"user-key").getStatusCode().value());
    }

    @Test void localModeNeedsNoApiKey(){
        var fake=new LocalReviewer(){
            @Override boolean installed(){return true;}
            @Override String generate(String text,String instructions,Map<String,Object> schema){
                assertEquals("She run.",text);
                return json.writeValueAsString(new ReviewController.Feedback("She runs.","명확해요.",
                    List.of(new ReviewController.Edit("run","runs","단수 주어")),"복습해 보세요."));
            }
        };
        var local=new ReviewController("","model","local",fake);
        var response=local.review(new ReviewController.Draft("She run."),"");
        assertEquals(200,response.getStatusCode().value());
        assertEquals("She runs.",((ReviewController.Feedback)response.getBody()).revised());
    }
    @Test void explainsInfinitiveWithoutChangingUnrelatedEdits(){
        var correction=new ReviewController.Edit("plan to opening","plans to open","incorrect");
        var explanation=ReviewController.explainInfinitive(correction).reason();
        assertTrue(explanation.contains("동사원형"));
        assertTrue(explanation.contains("3인칭 단수"));
        var other=new ReviewController.Edit("look forward to meet","look forward to meeting","다른 규칙");
        assertEquals(other,ReviewController.explainInfinitive(other));
    }
}
