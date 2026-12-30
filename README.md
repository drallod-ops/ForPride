# ForPride

Duel à l'épée en 2D pour mobile, jouable seul ou à deux à distance.

- Tout le jeu est dans `index.html`, hébergé par GitHub Pages.
- Le mode à deux passe par Firebase Realtime Database. L'adresse de la base se colle en haut de `index.html`, dans `FIREBASE_URL`.

Règles de la base Firebase :

```json
{
  "rules": {
    "duels": {
      "$code": {
        ".read": "$code.length === 6",
        ".write": "$code.length === 6"
      }
    }
  }
}
```
