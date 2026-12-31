FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /app
COPY pom.xml .
COPY src/main/java ./src/main/java
COPY src/main/resources/application.properties ./src/main/resources/application.properties
RUN mvn package -DskipTests

FROM mcr.microsoft.com/openjdk/jdk:21-ubuntu
WORKDIR /app
COPY --from=builder app/target/trachunom-0.0.1-SNAPSHOT.jar trachunom.jar
EXPOSE 8081
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar trachunom.jar"]
