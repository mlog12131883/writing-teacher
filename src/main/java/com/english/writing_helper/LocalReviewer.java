package com.english.writing_helper;

import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.net.*;
import java.net.http.*;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.Semaphore;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

@Component
class LocalReviewer {
    private static final Path ROOT = Path.of(".local-ai").toAbsolutePath();
    private static final Path SERVER = ROOT.resolve("bin/llama-server.exe");
    private static final Path MODEL = ROOT.resolve("model.gguf");
    private final HttpClient http = HttpClient.newBuilder().proxy(HttpClient.Builder.NO_PROXY)
        .connectTimeout(Duration.ofSeconds(2)).build();
    private final JsonMapper json = JsonMapper.builder().build();
    private final Semaphore available = new Semaphore(1);
    @org.springframework.beans.factory.annotation.Value("${writing.ai.server:}")
    private String service="";
    private Process process;
    private URI base;
    private String token;

    boolean installed() {
        return !service.isBlank() || Files.isRegularFile(SERVER) && Files.isRegularFile(MODEL);
    }

    private synchronized void start() throws IOException, InterruptedException {
        if (!service.isBlank()) {
            base=URI.create(service);
            token="local";
            return;
        }
        if (process != null && process.isAlive()) return;
        if (!installed()) throw new IOException("Local model not installed");
        int port;
        try (var socket = new ServerSocket(0,1,InetAddress.getByName("127.0.0.1"))) {
            port = socket.getLocalPort();
        }
        base = URI.create("http://127.0.0.1:"+port);
        token = UUID.randomUUID().toString();
        var builder = new ProcessBuilder(SERVER.toString(), "-m", MODEL.toString(),
            "--host","127.0.0.1","--port",Integer.toString(port),"--offline","--no-ui",
            "--reasoning","off","--parallel","1","-c","6144","-t","6","--no-warmup",
            "--sleep-idle-seconds","600","--log-disable");
        builder.environment().put("LLAMA_API_KEY",token);
        builder.environment().remove("OPENAI_API_KEY");
        process = builder.redirectOutput(ProcessBuilder.Redirect.DISCARD)
            .redirectError(ProcessBuilder.Redirect.DISCARD).start();
        try {
            var health = HttpRequest.newBuilder(base.resolve("/health")).timeout(Duration.ofSeconds(2)).build();
            for (int i=0; i<120 && process.isAlive(); i++) {
                Thread.sleep(250);
                try {
                    if (http.send(health,HttpResponse.BodyHandlers.discarding()).statusCode()==200) return;
                } catch (IOException loading) { /* not listening yet */ }
            }
            throw new IOException("Local model failed to start");
        } catch (IOException | InterruptedException ex) {
            stop();
            throw ex;
        }
    }

    String generate(String text, String instructions, Map<String,Object> schema) throws IOException, InterruptedException {
        if (!available.tryAcquire()) return null;
        try {
            start();
            var body = Map.of("temperature",0.1,"max_tokens",1800,
                "messages",List.of(Map.of("role","system","content",instructions),
                    Map.of("role","user","content",text)),
                "response_format",Map.of("type","json_schema","json_schema",
                    Map.of("name","review","schema",schema,"strict",true)));
            var request=HttpRequest.newBuilder(base.resolve("/v1/chat/completions"))
                .header("Content-Type","application/json").header("Authorization","Bearer "+token)
                .timeout(Duration.ofSeconds(240))
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build();
            var response=http.send(request,HttpResponse.BodyHandlers.ofString());
            if (response.statusCode()!=200) throw new IOException("Local inference failed");
            var choice=json.readTree(response.body()).path("choices").path(0);
            if (!"stop".equals(choice.path("finish_reason").asString("")))
                throw new IOException("Incomplete response");
            return choice.path("message").path("content").asString();
        } finally {
            available.release();
        }
    }

    @PreDestroy
    synchronized void stop() {
        if (process!=null) process.destroy();
        process=null;
    }
}
