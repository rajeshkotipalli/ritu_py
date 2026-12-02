# RITU: Loose Leaf Tea for Six Seasons

A tea storefront built with a static front end (HTML, CSS, vanilla JS) and a small
**Flask** backend that stores orders, contact messages and newsletter sign-ups in **SQLite**.

## Features

- Season slider home page, blend listing with filter and sort, blend detail pages
- "Find your season" quiz, gift boxes, brewing guide with timer
- Wishlist, bag, checkout, order history, search (press `/`)
- Server-side price calculation: totals sent by the browser are ignored
- Prices and delivery fees are read from `static/js/data.js` and `static/js/config.js`
  (single source of truth for page and server)

## Tech Stack

- **Backend:** Python, Flask, SQLite
- **Frontend:** HTML, CSS, vanilla JavaScript (no build step)
- **Fonts:** Cormorant Garamond, Mukta, Tiro Devanagari Sanskrit (SIL OFL, licences in `static/assets/fonts`)

## Project Structure

```
ritu_py/
├── app.py            # Flask server + JSON API
├── manage.py         # CLI to read orders, messages, subscribers
├── requirements.txt
└── static/           # Storefront (index.html, css/, js/, assets/)
```

## Getting Started

```bash
git clone https://github.com/RajeshKotipalli/ritu_py.git
cd ritu_py

python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

pip install -r requirements.txt
python app.py
```

Open http://localhost:8000

### Environment variables

| Variable  | Default     | Purpose                      |
|-----------|-------------|------------------------------|
| `PORT`    | `8000`      | Port for the dev server      |
| `RITU_DB` | `./ritu.db` | Path of the SQLite database  |
| `DEBUG`   | unset       | Set to enable Flask debug    |

## API Endpoints

| Method | Endpoint          | Description              |
|--------|-------------------|--------------------------|
| POST   | `/api/orders`     | Place an order           |
| POST   | `/api/contact`    | Send a contact message   |
| POST   | `/api/newsletter` | Subscribe to newsletter  |

## Viewing Customer Data

```bash
python manage.py orders
python manage.py messages
python manage.py subscribers
```

## Production

```bash
pip install gunicorn
gunicorn -w 2 app:app            # Linux / Mac

pip install waitress
waitress-serve --port 8000 app:app   # Windows
```

Run it behind HTTPS. Payment is cash/UPI on delivery only; to accept cards, integrate a
payment provider in `create_order` in `app.py`.

## Customising

- `static/js/config.js`: delivery charges, contact email, API endpoints
- `static/js/data.js`: product names, prices, ingredients, brewing details (sample content)

## Author

**Rajesh Kotipalli**, [@RajeshKotipalli](https://github.com/RajeshKotipalli)
