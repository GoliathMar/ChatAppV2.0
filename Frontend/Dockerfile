# Wybrałem obraz `nginx:1.25-alpine`.
# W przypadku serwowania czystych plików statycznych (HTML, CSS, JS), serwer Nginx będzie najszybszym i najlżejszym rozwiązaniem.
# Obrazy bazujące na systemie Alpine Linux są niezwykle małe (kilka megabajtów) i bezpieczne dzięki zredukowanej powierzchni ataku (minimalistyczny system operacyjny), co sprawia, że są rynkowym standardem dla uruchamiania Nginx.

FROM nginx:1.25-alpine

# Skopiowanie naszych plików frontendowych do domyślnego folderu serwowanego przez Nginx
COPY . /usr/share/nginx/html

# Expose portu domyślnego dla Nginx
EXPOSE 80

# Uruchomienie Nginx
CMD ["nginx", "-g", "daemon off;"]

