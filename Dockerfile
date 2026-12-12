FROM eclipse-temurin:25-jdk-alpine AS build
WORKDIR /work
COPY gradlew build.gradle.kts settings.gradle.kts ./
COPY gradle gradle
RUN sed -i 's/\r$//' gradlew && chmod +x gradlew
RUN --mount=type=cache,target=/root/.gradle ./gradlew --no-daemon help
COPY src src
RUN --mount=type=cache,target=/root/.gradle ./gradlew --no-daemon test bootJar

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /work/build/libs/*.jar app.jar
USER 10001
EXPOSE 8080
ENTRYPOINT ["java","-jar","app.jar"]
