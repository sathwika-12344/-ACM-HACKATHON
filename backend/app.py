"""Backend API for Nutrition Label Generator

Provides simple endpoints for authentication (demo), nutrition calculation and PDF label generation.
This implementation is intentionally small and suitable for a local/demo environment. It stores demo
users in a JSON file and uses the provided `nutrition_data.csv` as the ingredient database.
"""

import os
import json
import uuid
from datetime import datetime
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import pandas as pd
from label_generator import generate_label

BASE_DIR = os.path.dirname(__file__)
NUTRITION_CSV = os.path.join(BASE_DIR, 'nutrition_data.csv')
USERS_FILE = os.path.join(BASE_DIR, 'users.json')

app = Flask(__name__)
CORS(app)


def load_users():
    if not os.path.exists(USERS_FILE):
        # create default demo user
        users = {"admin": "1234"}
        with open(USERS_FILE, 'w') as f:
            json.dump(users, f)
        return users
    with open(USERS_FILE, 'r') as f:
        try:
            return json.load(f)
        except Exception:
            return {}


def save_users(users):
    with open(USERS_FILE, 'w') as f:
        json.dump(users, f)


# Load nutrition database
if os.path.exists(NUTRITION_CSV):
    nutrition_df = pd.read_csv(NUTRITION_CSV)
else:
    nutrition_df = pd.DataFrame(columns=['ingredient', 'calories', 'protein', 'fat', 'carbs'])


def get_nutrition(ingredient, weight):
    if weight is None:
        weight = 0
    row = nutrition_df[nutrition_df['ingredient'].str.lower() == str(ingredient).lower()]
    if not row.empty:
        factor = float(weight) / 100.0
        calories = float(row['calories'].values[0]) * factor
        protein = float(row['protein'].values[0]) * factor
        fat = float(row['fat'].values[0]) * factor
        carbs = float(row['carbs'].values[0]) * factor
        return calories, protein, fat, carbs
    # fallback: return zeros
    return 0.0, 0.0, 0.0, 0.0


@app.route('/api/ingredients', methods=['GET'])
def list_ingredients():
    """Return a list of available ingredient names (optionally filter with ?q=)"""
    q = request.args.get('q', '').strip().lower()
    names = nutrition_df['ingredient'].astype(str).tolist()
    if q:
        names = [n for n in names if q in n.lower()]
    return jsonify({'ingredients': names})


@app.route('/api/calculate', methods=['POST'])
def calculate():
    payload = request.get_json() or {}
    ingredients = payload.get('ingredients', [])
    total = {'calories': 0.0, 'protein': 0.0, 'fat': 0.0, 'carbs': 0.0}
    for item in ingredients:
        name = item.get('name')
        weight = item.get('weight', 0)
        cal, prot, fat, carb = get_nutrition(name, weight)
        total['calories'] += cal
        total['protein'] += prot
        total['fat'] += fat
        total['carbs'] += carb
    # round results
    for k in total:
        total[k] = round(total[k], 2)
    return jsonify(total)


@app.route('/api/label', methods=['POST'])
def label():
    """Generate a PDF nutrition label and return it as an attachment."""
    payload = request.get_json() or {}
    # generate a unique filename to avoid collisions
    uid = uuid.uuid4().hex
    fname = f"nutrition_label_{uid}.pdf"
    out_path = os.path.join(BASE_DIR, fname)
    # delegate to label_generator; pass output path if supported
    try:
        pdf_path = generate_label(payload, out_path)
    except TypeError:
        # older signature: generate_label(data)
        pdf_path = generate_label(payload)
    # ensure file exists
    if not os.path.exists(pdf_path):
        return jsonify({'error': 'Failed to generate PDF'}), 500
    return send_file(pdf_path, as_attachment=True)


@app.route('/api/signup', methods=['POST'])
def signup():
    data = request.get_json() or {}
    username = (data.get('username') or '').strip()
    password = (data.get('password') or '').strip()
    if not username or not password:
        return jsonify({'error': 'username and password are required'}), 400
    users = load_users()
    if username in users:
        return jsonify({'error': 'username exists'}), 400
    users[username] = password
    save_users(users)
    return jsonify({'ok': True, 'username': username})


@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    username = (data.get('username') or '').strip()
    password = (data.get('password') or '').strip()
    users = load_users()
    if users.get(username) == password:
        return jsonify({'ok': True, 'username': username})
    return jsonify({'error': 'invalid credentials'}), 401


if __name__ == '__main__':
    # production should set debug=False
    app.run(host='0.0.0.0', port=5000, debug=True)