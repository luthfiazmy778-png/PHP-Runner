#pragma once

#include <string>

bool php_http_sapi_initialize(const std::string& root);
bool php_http_sapi_execute(const std::string& request);
void php_http_sapi_shutdown();
