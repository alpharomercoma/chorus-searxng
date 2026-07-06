FROM docker.io/searxng/searxng:latest

# HF Spaces runs the container as UID 1000, but the image's files are owned
# by the `searxng` user (UID 977). Config/cache dirs must be accessible to
# whichever UID actually runs.
USER root
RUN mkdir -p /etc/searxng /var/cache/searxng \
 && chmod -R 777 /etc/searxng /var/cache/searxng
COPY --chmod=644 settings.yml /etc/searxng/settings.yml
USER searxng

ENV SEARXNG_BASE_URL="https://alpharomercoma-searxng.hf.space/"

EXPOSE 8080
