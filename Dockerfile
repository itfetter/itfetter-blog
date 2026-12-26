FROM python:3.13-slim

LABEL org.opencontainers.image.source="https://github.com/itfetter/itfetter-blog"
WORKDIR /app
RUN python -m pip install --no-cache-dir --only-binary=:all: cryptography==51.0.1 Pillow==12.2.0
COPY diagnostics.py diagnostics.js server.py content_store.py content.js index.html styles.css search.js markdown.js lighthouse.js studio.html cover.js admin.js ./
COPY assets/ ./assets/
RUN mkdir /data && chown 10001:10001 /data
ENV BLOG_DATA_DIR=/data BLOG_PORT=8081
ARG BLOG_REVISION=unknown
ENV BLOG_REVISION=$BLOG_REVISION
USER 10001:10001
ENTRYPOINT ["python", "-B", "-u", "server.py"]
CMD ["--production"]
