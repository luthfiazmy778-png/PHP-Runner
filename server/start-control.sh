#!/data/data/com.termux/files/usr/bin/bash

cd "$HOME/storage/shared/PHP-Runner"

php -S 127.0.0.1:8787 server/api-router.php
