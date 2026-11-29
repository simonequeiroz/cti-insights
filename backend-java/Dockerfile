# Imagem do back-end (Spring Boot) para o Render.
# O Render não roda Java direto: ele monta esta imagem a partir do GitHub.
#
# O plano gratuito tem só 0,1 de processador, e o Java não ligava a tempo
# ("Port scan timeout"). Por isso a imagem usa duas técnicas que fazem o
# Spring ligar cerca de 2 vezes mais rápido (medido: 2,1 s -> 0,97 s):
#   - CDS (Class Data Sharing): um "ensaio" na montagem salva as classes já
#     carregadas e organizadas em app.jsa; ao ligar, o Java só lê esse arquivo.
#   - C1 (-XX:TieredStopAtLevel=1): usa só o compilador rápido do Java, que
#     gasta menos processador ao ligar.

# Etapa 1: compila o projeto com o JDK 21 (mesmo comando do mvnw local)
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
COPY src src
RUN chmod +x mvnw && ./mvnw -B -q package -DskipTests
# Desmonta o .jar em pastas (app.jar + lib/): é o formato que o CDS precisa
RUN cp target/*.jar app.jar && java -Djarmode=tools -jar app.jar extract --destination extraido

# Etapa 2: só o necessário para rodar (imagem menor, sem o compilador)
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/extraido/ ./
# Memória limitada para caber nos 512 MB do plano gratuito + compilador rápido.
# Valem para o ensaio e para o uso real (o CDS exige as mesmas opções).
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k -XX:TieredStopAtLevel=1"
# Ensaio: liga o Spring até logo antes de conectar ao banco e salva app.jsa
RUN java -XX:ArchiveClassesAtExit=app.jsa -Dspring.context.exit=onRefresh -jar app.jar
# O Render informa a porta na variável PORT (application.properties: server.port)
EXPOSE 8080
CMD ["java", "-XX:SharedArchiveFile=app.jsa", "-jar", "app.jar"]
