import time
from flask import Flask, request, jsonify
from flask_cors import CORS
from google import genai
from dotenv import load_dotenv
import os

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Gemini API Key
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("Gemini API Key not found!")

client = genai.Client(api_key=api_key)


@app.route("/")
def home():
    return "Uday AI Backend is Running!"

@app.route("/chat", methods=["POST"])
def chat():

    data = request.get_json()
    message = data.get("message", "").strip()

    if not message:
        return jsonify({"reply": "Please enter a message."}), 400

    for attempt in range(3):

        try:
            response = client.models.generate_content(
              model="gemini-3.5-flash-lite",
                contents=message
            )

            return jsonify({
                "reply": response.text
            })

        except Exception as e:

            print("AI Error:", e)

            if attempt < 2 and "503" in str(e):
                time.sleep(3 * (attempt + 1))
                continue

            return jsonify({
                "reply": "AI server is busy. Please try again later."
            }), 503



if __name__ == "__main__":
    app.run(debug=True, port=5000)