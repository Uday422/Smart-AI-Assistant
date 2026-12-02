// =====================================
// UDAY AI - SMART ASSISTANT
// =====================================

// CHAT STORAGE
let chats = JSON.parse(localStorage.getItem("udayAIChats")) || [];
let currentChatId = null;

const chatMessages = document.getElementById("chatMessages");
const input = document.getElementById("userInput");
const historyList = document.getElementById("historyList");


// =====================================
// SAVE CHATS
// =====================================

function saveChats() {
    localStorage.setItem("udayAIChats", JSON.stringify(chats));
}


// =====================================
// CLOCK AND DATE FEATURE
// =====================================

function getClockReply(message) {

    const question = message.toLowerCase();

    const dateKeywords = [
        "today's date",
        "today date",
        "current date",
        "aaj ki date",
        "aaj ki tarikh"
    ];

    const timeKeywords = [
        "time",
        "kitne baje",
        "samay",
        "waqt",
        "clock"
    ];

    const now = new Date();

    if (dateKeywords.some(word => question.includes(word))) {

        return "Today's date is " +
            now.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });
    }

    if (timeKeywords.some(word => question.includes(word))) {

        return "Current time is " +
            now.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            });
    }

    return null;
}


// =====================================
// SMART CALCULATOR
// =====================================

function getCalculatorReply(message) {

    let expression = message.toLowerCase();

    expression = expression
        .replace(/calculate|what is|solve|slove|kitna hota hai|answer|=?/g, "")
        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .trim();

    // Only mathematical characters allowed
    if (!/^[0-9+\-*/().%\s]+$/.test(expression)) {
        return null;
    }

    try {

        const result = Function(
            '"use strict"; return (' + expression + ')'
        )();

        if (!Number.isFinite(result)) {
            return "Invalid mathematical expression.";
        }

        return "The answer is: " + result;

    } catch (error) {

        return null;
    }
}


// =====================================
// CREATE NEW CHAT
// =====================================

function newChat() {

    currentChatId = null;

    chatMessages.innerHTML = `
        <div class="message ai-message">
            Hello! Welcome to Uday AI.
            How can I help you today?
        </div>
    `;

    input.value = "";
    renderHistory();
}


// =====================================
// GET CURRENT CHAT
// =====================================

function getCurrentChat() {
    return chats.find(chat => chat.id === currentChatId);
}


// =====================================
// DISPLAY MESSAGE
// =====================================

function addMessage(sender, text) {

    const message = document.createElement("div");

    message.className =
        sender === "user"
            ? "message user-message"
            : "message ai-message";

    message.innerText = text;

    chatMessages.appendChild(message);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}


// =====================================
// DISPLAY CHAT HISTORY
// =====================================

function renderHistory() {

    historyList.innerHTML = "";

    chats.slice().reverse().forEach(chat => {

        const item = document.createElement("div");

        item.className = "history-item";
        item.innerText = chat.title;

        item.onclick = function () {
            openChat(chat.id);
        };

        historyList.appendChild(item);
    });
}


// =====================================
// OPEN OLD CHAT
// =====================================

function openChat(id) {

    currentChatId = id;

    const chat = getCurrentChat();

    if (!chat) return;

    chatMessages.innerHTML = "";

    chat.messages.forEach(message => {
        addMessage(message.sender, message.text);
    });

    renderHistory();
}


// =====================================
// CLEAR CURRENT CHAT
// =====================================

function clearChat() {

    if (!currentChatId) {
        newChat();
        return;
    }

    chats = chats.filter(chat => chat.id !== currentChatId);

    currentChatId = null;

    saveChats();
    newChat();
}


// =====================================
// SEND MESSAGE TO AI
// =====================================

async function sendMessage() {

    const message = input.value.trim();

    if (message === "") return;

    // Create new chat
    if (!currentChatId) {

        currentChatId = Date.now().toString();

        chats.push({
            id: currentChatId,
            title: message.substring(0, 35),
            messages: []
        });
    }

    const chat = getCurrentChat();

    chat.messages.push({
        sender: "user",
        text: message
    });

    addMessage("user", message);

    input.value = "";

    saveChats();
    renderHistory();


    // =================================
    // CHECK CALCULATOR
    // =================================

    const calculatorReply = getCalculatorReply(message);

    if (calculatorReply !== null) {

        chat.messages.push({
            sender: "ai",
            text: calculatorReply
        });

        addMessage("ai", calculatorReply);
        speakText(calculatorReply);

        saveChats();
        return;
    }


    // =================================
    // CHECK CLOCK
    // =================================

    const clockReply = getClockReply(message);

    if (clockReply) {

        chat.messages.push({
            sender: "ai",
            text: clockReply
        });

        addMessage("ai", clockReply);
        speakText(clockReply);

        saveChats();
        return;
    }


    // =================================
    // GEMINI AI RESPONSE
    // =================================

    const thinking = document.createElement("div");

    thinking.className = "message ai-message";
    thinking.innerText = "Uday AI is thinking...";

    chatMessages.appendChild(thinking);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    try {

        const result = await fetch(
            "http://127.0.0.1:5000/chat",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: message
                })
            }
        );

        const data = await result.json();

        thinking.remove();

        if (!result.ok) {
            throw new Error(data.reply || "AI server error");
        }

        const reply = data.reply || "No response received.";

        chat.messages.push({
            sender: "ai",
            text: reply
        });

        addMessage("ai", reply);
        speakText(reply);

        saveChats();

    } catch (error) {

        thinking.remove();

        const errorMessage =
            "Sorry! AI server se connection nahi ho paya. Please try again.";

        addMessage("ai", errorMessage);

        console.error("Uday AI Error:", error);
    }
}


// =====================================
// VOICE INPUT
// =====================================

function startVoice() {

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        alert("Voice recognition is not supported. Please use Chrome.");
        return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = function () {
        input.placeholder = "Listening...";
    };

    recognition.onresult = function (event) {

        const voiceText = event.results[0][0].transcript;

        input.value = voiceText;

        sendMessage();
    };

    recognition.onerror = function () {
        input.placeholder = "Voice recognition failed. Try again.";
    };

    recognition.onend = function () {
        input.placeholder = "Message Uday AI...";
    };

    recognition.start();
}


// =====================================
// VOICE OUTPUT
// =====================================

function speakText(text) {

    if (!("speechSynthesis" in window)) {
        return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = "en-IN";
    speech.rate = 1;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
}


// STOP AI VOICE

function stopSpeaking() {

    window.speechSynthesis.cancel();
}


// =====================================
// LOAD APPLICATION
// =====================================

function loadApp() {

    renderHistory();
    newChat();
}

loadApp();