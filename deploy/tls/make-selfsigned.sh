#!/usr/bin/env bash
# 在 ECS 上跑：给公网入口自签一套 CA + 服务端证书（幂等，已存在且没过期就不重签）。
# 为什么要自签：现在没域名，Let's Encrypt 签不了 IP。以后拿到域名换成真证书只改 nginx 里两行路径。
# 用法：bash make-selfsigned.sh 39.106.107.129
set -euo pipefail

IP="${1:?要传服务端公网 IP，例如：bash make-selfsigned.sh 39.106.107.129}"
DIR=/etc/english-notebook/tls
DAYS_CA=3650
DAYS_SRV=825   # 浏览器对超过 825 天的服务端证书会警告，CA 长没关系

mkdir -p "$DIR"
cd "$DIR"

if [ ! -f ca.key ]; then
  openssl genrsa -out ca.key 4096
  openssl req -x509 -new -nodes -key ca.key -sha256 -days "$DAYS_CA" \
    -subj "/C=CN/O=WordCat/OU=WordCat Self Root CN=WordCat Self Root CA" -out ca.crt
  echo "CA 已生成：$DIR/ca.crt"
fi

if [ ! -f server.key ] || ! openssl x509 -in server.crt -noout -checkend 864000 2>/dev/null; then
  openssl genrsa -out server.key 2048
  openssl req -new -key server.key -subj "/C=CN/O=WordCat/OU=WordCat Server/CN=$IP" -out server.csr
  printf "subjectAltName=IP:%s\nextendedKeyUsage=serverAuth\n" "$IP" > san.cnf
  openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
    -days "$DAYS_SRV" -sha256 -extfile san.cnf -out server.crt
  rm -f server.csr san.cnf
  echo "服务端证书已生成/续期：$DIR/server.crt（SAN=IP:$IP，$DAYS_SRV 天）"
fi

chmod 600 "$DIR"/*.key
chmod 644 "$DIR"/*.crt
openssl x509 -in server.crt -noout -subject -dates -ext subjectAltName
echo "OK：证书在 $DIR，手机要信任的是 ca.crt"
