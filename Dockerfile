FROM node:22-bookworm-slim AS ui-build
WORKDIR /app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY public public
COPY src src
COPY tailwind.config.js postcss.config.js ./
ENV REACT_APP_USER_API=/user-api REACT_APP_INTERVIEW_API=/interview-api REACT_APP_PREP_API=/prep-api
RUN npm run build

FROM nginx:stable-alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=ui-build /app/build /usr/share/nginx/html

FROM maven:3.9-eclipse-temurin-21 AS java-build
WORKDIR /app
ARG MODULE
COPY ${MODULE}/pom.xml .
COPY ${MODULE}/src src
RUN --mount=type=cache,target=/root/.m2,sharing=locked mvn -B -q -DskipTests package

FROM eclipse-temurin:21-jre AS java
WORKDIR /app
COPY --from=java-build /app/target/*.jar /app/service.jar
ENTRYPOINT ["java","-jar","/app/service.jar"]

FROM python:3.11-slim AS prep
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch && pip install --no-cache-dir -r requirements.txt
COPY backend/main.py backend/llm.py backend/resume_pdf.py ./
COPY src/practicePaths.json ./
CMD ["python","-m","uvicorn","main:app","--host","0.0.0.0","--port","8082"]
