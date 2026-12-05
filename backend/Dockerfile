# Imagen del backend para publicarlo en un servicio en la nube (por ejemplo, Render).
# Apache + PHP 8.3 con la extensión pdo_mysql y mod_rewrite (para .htaccess).
FROM php:8.3-apache

RUN docker-php-ext-install pdo_mysql \
    && a2enmod rewrite headers \
    && sed -i 's/AllowOverride None/AllowOverride All/g' /etc/apache2/apache2.conf

COPY . /var/www/html/

# Render indica el puerto en la variable PORT; Apache se ajusta al iniciar.
CMD sed -i "s/80/${PORT:-80}/g" /etc/apache2/sites-available/000-default.conf /etc/apache2/ports.conf \
    && apache2-foreground
