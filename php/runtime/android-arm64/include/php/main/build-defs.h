/*
   +----------------------------------------------------------------------+
   | Copyright (c) The PHP Group                                          |
   +----------------------------------------------------------------------+
   | This source file is subject to version 3.01 of the PHP license,      |
   | that is bundled with this package in the file LICENSE, and is        |
   | available through the world-wide-web at the following url:           |
   | https://www.php.net/license/3_01.txt                                 |
   | If you did not receive a copy of the PHP license and are unable to   |
   | obtain it through the world-wide-web, please send a note to          |
   | license@php.net so we can mail you a copy immediately.               |
   +----------------------------------------------------------------------+
   | Author: Stig Sæther Bakken <ssb@php.net>                             |
   +----------------------------------------------------------------------+
*/

#define CONFIGURE_COMMAND " './configure'  '--disable-all' '--enable-shared=no' '--enable-static=yes' '--with-config-file-path=/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/etc/' '--with-config-file-scan-dir=/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/etc/conf.d/' '--enable-zts' '--enable-embed' '--enable-bcmath' '--enable-ctype' '--enable-filter' '--with-gmp=/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/gmp' '--host=aarch64-linux-android' '--disable-cli' '--without-pcre-jit' '--without-pear' 'host_alias=aarch64-linux-android' 'PKG_CONFIG_PATH=/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/gmp/lib/pkgconfig:/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/mpfr/lib/pkgconfig' 'PKG_CONFIG_LIBDIR=/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/gmp/lib/pkgconfig:/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/mpfr/lib/pkgconfig' 'LDFLAGS=-L/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/gmp/lib -L/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/mpfr/lib -Wl,-z,common-page-size=16384 -Wl,-z,max-page-size=16384 '"
#define PHP_ODBC_CFLAGS	"@ODBC_CFLAGS@"
#define PHP_ODBC_LFLAGS		"@ODBC_LFLAGS@"
#define PHP_ODBC_LIBS		"@ODBC_LIBS@"
#define PHP_ODBC_TYPE		"@ODBC_TYPE@"
#define PHP_PROG_SENDMAIL	"/usr/sbin/sendmail"
#define PEAR_INSTALLDIR         ""
#define PHP_INCLUDE_PATH	".:"
#define PHP_EXTENSION_DIR       "/usr/local/lib/php/extensions/no-debug-zts-20240924"
#define PHP_PREFIX              "/usr/local"
#define PHP_BINDIR              "/usr/local/bin"
#define PHP_SBINDIR             "/usr/local/sbin"
#define PHP_MANDIR              "/usr/local/php/man"
#define PHP_LIBDIR              "/usr/local/lib/php"
#define PHP_DATADIR             "/usr/local/share/php"
#define PHP_SYSCONFDIR          "/usr/local/etc"
#define PHP_LOCALSTATEDIR       "/usr/local/var"
#define PHP_CONFIG_FILE_PATH    "/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/etc/"
#define PHP_CONFIG_FILE_SCAN_DIR    "/home/runner/work/swoole-cli/swoole-cli/var/android-arm64-v8a/deps/etc/conf.d/"
#define PHP_SHLIB_SUFFIX        "so"
#define PHP_SHLIB_EXT_PREFIX    ""
