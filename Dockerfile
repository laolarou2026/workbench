FROM nginx:1.27-alpine

# 站点与 Nginx 配置直接打进镜像，避免 NAS 上相对挂载路径解析错误导致 403（空目录）
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY site/ /usr/share/nginx/html/

# 确保 nginx 运行用户可读（防止宿主机权限过严导致 403）
RUN chmod -R a+rX /usr/share/nginx/html

EXPOSE 80