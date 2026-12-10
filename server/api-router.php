<?php

$path = parse_url($_SERVER["REQUEST_URI"], PHP_URL_PATH);

if ($path === "/api/control") {
    require __DIR__ . "/api/control.php";
    return true;
}

http_response_code(404);
header("Content-Type: application/json");
echo json_encode([
    "success" => false,
    "message" => "Endpoint tidak ditemukan"
]);
