# Plain HTML, CSS and JavaScript: no build step, nginx serves src/ as it is.
FROM nginx:alpine

ARG GIT_VERSION=dev
ENV GIT_VERSION=$GIT_VERSION

# The nginx image turns templates into conf.d/*.conf at start, filling in ${GIT_VERSION}.
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY src/ /usr/share/nginx/html/

EXPOSE 80
