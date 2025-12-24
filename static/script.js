// Theme handling
function initializeTheme() {
    try {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
    } catch (error) {
        console.error('Theme initialization failed:', error);
        document.documentElement.setAttribute('data-theme', 'dark');
    }
}

function toggleTheme() {
    try {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    } catch (error) {
        console.error('Theme toggle failed:', error);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initializeTheme();
    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) toggleBtn.addEventListener('click', toggleTheme);
});

// Voice recognition
let recognition = null;
let isListening = false;

function initializeVoiceRecognition() {
    try {
        if (!window.SpeechRecognition && !window.webkitSpeechRecognition) {
            throw new Error('Speech recognition not supported');
        }
        
        recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript;
            document.getElementById("user-input").value = transcript;
            sendMessage();
        };

        recognition.onerror = function(event) {
            console.error('Speech recognition error:', event.error);
            isListening = false;
            updateMicButton();
            
            let errorMsg = "Voice recognition error. ";
            if (event.error === 'not-allowed') {
                errorMsg = "Microphone access denied. Please allow microphone access and try again.";
            } else if (event.error === 'no-speech') {
                errorMsg = "No speech detected. Please try speaking again.";
            } else if (event.error === 'network') {
                errorMsg = "Network error. Please check your connection.";
            }
            
            const chatBox = document.getElementById("chat-box");
            if (chatBox) {
                const errorMessage = document.createElement("div");
                errorMessage.className = "message bot error";
                errorMessage.textContent = errorMsg;
                chatBox.appendChild(errorMessage);
                chatBox.scrollTop = chatBox.scrollHeight;
            }
        };

        recognition.onend = function() {
            isListening = false;
            updateMicButton();
        };
    } catch (error) {
        console.error('Failed to initialize speech recognition:', error);
        const chatBox = document.getElementById("chat-box");
        if (chatBox) {
            const errorMessage = document.createElement("div");
            errorMessage.className = "message bot error";
            errorMessage.textContent = "Speech recognition is not supported in this browser.";
            chatBox.appendChild(errorMessage);
            chatBox.scrollTop = chatBox.scrollHeight;
        }
    }
}

function toggleVoiceInput() {
    if (!recognition) {
        initializeVoiceRecognition();
        if (!recognition) return; // Exit if initialization failed
    }

    try {
        if (isListening) {
            recognition.stop();
        } else {
            recognition.start();
            isListening = true;
        }
        updateMicButton();
    } catch (error) {
        console.error('Voice input error:', error);
        isListening = false;
        updateMicButton();
    }
}

function updateMicButton() {
    const micButton = document.getElementById("mic-button");
    if (!micButton) return;

    const micIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>';
    const micActiveIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="red" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>';
    
    micButton.innerHTML = isListening ? micActiveIcon : micIcon;
    micButton.classList.toggle("listening", isListening);
}

// Send message to backend
async function sendMessage() {
    const input = document.getElementById("user-input");
    const chatBox = document.getElementById("chat-box");
    
    if (!input || !chatBox) {
        console.error('Required elements not found');
        return;
    }
    
    const message = input.value.trim();

    if (message !== "") {
        // User message
        const userMessage = document.createElement("div");
        userMessage.className = "message user";
        userMessage.textContent = message;
        chatBox.appendChild(userMessage);

        // Loading animation
        const loadingMessage = document.createElement("div");
        loadingMessage.className = "message bot loading";
        loadingMessage.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
        chatBox.appendChild(loadingMessage);
        chatBox.scrollTop = chatBox.scrollHeight;

        try {
            console.log('Sending message:', message);
            const response = await fetch('/send_message', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify({ message: message }),
                credentials: 'same-origin'
            });
            
            console.log('Response status:', response.status);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('Response data:', data);

            // Replace loading message with bot response
            loadingMessage.className = "message bot";
            loadingMessage.innerHTML = "";
            loadingMessage.textContent = data.response || 'No response received';
        } catch (error) {
            console.error('Error:', error);
            // Replace loading message with error message
            loadingMessage.className = "message bot error";
            loadingMessage.innerHTML = "";
            loadingMessage.textContent = "Error: " + error.message + ". Please try again.";
        }

        // Clear input and scroll to bottom
        input.value = "";
        chatBox.scrollTop = chatBox.scrollHeight;
    }
}

const userInput = document.getElementById("user-input");
if (userInput) {
    userInput.addEventListener("keypress", function(event) {
        if (event.key === "Enter") {
            event.preventDefault();
            sendMessage();
        }
    });
}
