cmake_minimum_required(VERSION 3.22.1)
project(phpruntime LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(PHP_SDK "${CMAKE_CURRENT_SOURCE_DIR}/../../../../../php/runtime/android-arm64")

add_library(phpruntime SHARED
    native-lib.cpp
    php-runtime.cpp
    http-server.cpp
)

target_include_directories(phpruntime PRIVATE
    "${PHP_SDK}/include"
    "${PHP_SDK}/include/php"
    "${PHP_SDK}/include/phpx"
)

find_library(android-lib android)
find_library(log-lib log)

if(EXISTS "${PHP_SDK}/lib/libphpx.a")
    add_library(phpx STATIC IMPORTED)
    set_target_properties(phpx PROPERTIES
        IMPORTED_LOCATION "${PHP_SDK}/lib/libphpx.a")
endif()

if(EXISTS "${PHP_SDK}/lib/libphp.a")
    add_library(php STATIC IMPORTED)
    set_target_properties(php PROPERTIES
        IMPORTED_LOCATION "${PHP_SDK}/lib/libphp.a")
endif()

if(TARGET phpx AND TARGET php)
    target_link_libraries(phpruntime PRIVATE phpx php ${android-lib} ${log-lib})
else()
    message(WARNING "PHP SDK belum tersedia. Native runtime belum dapat ditautkan.")
endif()
