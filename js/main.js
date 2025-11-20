// --- 1. DOM ELEMENTS ---
const loginScreen = document.getElementById('login-screen');
const loginBtn = document.getElementById('login-btn');
const usernameInput = document.getElementById('username-input');
const phoneInput = document.getElementById('phone-input');
const myProfilePic = document.getElementById('my-profile-pic');

// Nav Rail Items
const navChat = document.getElementById('nav-chat');
const navStatus = document.getElementById('nav-status');
const navComm = document.getElementById('nav-community');
const navProfile = document.getElementById('nav-profile'); 

// Sidebar Sections
const sideChat = document.getElementById('side-chat');
const sideStatus = document.getElementById('side-status');
const sideComm = document.getElementById('side-community');
const sideProfile = document.getElementById('side-profile'); 

// Profile Sidebar Fields
const profileDisplayName = document.getElementById('profile-display-name');
const profileDisplayPhone = document.getElementById('profile-display-phone');
const profilePhoneSection = document.getElementById('profile-phone-section');
const profileDisplayImg = document.getElementById('profile-display-img');

// Chat Window Elements
const welcomeScreen = document.getElementById('welcome-screen');
const actualChat = document.getElementById('actual-chat');
const chatHeaderName = document.querySelector('.chatheader h3');
const chatHeaderImg = document.querySelector('.chatheader .imgbox img');

// Socket & Messaging
const socket = io();
const messageContainer = document.querySelector('.messagebox');
const messageInput = document.querySelector('.messageinput input[type="text"]');
const micBtn = document.getElementById('mic-btn');
const chatItems = document.querySelectorAll('#side-chat .chat-list .chat');

// Search & Context Menu
const searchInput = document.getElementById('search-input');
const contextMenu = document.getElementById('context-menu');

// Attachment Elements
const addBtn = document.getElementById('add-btn');
const attachmentMenu = document.getElementById('attachment-menu');
const btnDocument = document.getElementById('btn-document');
const fileInput = document.getElementById('file-input');
const emojiBtn = document.getElementById('emoji-btn');
const emojiPicker = document.getElementById('emoji-picker');


// --- GLOBAL VARIABLES ---
let currentUser = "You";
let currentUserPhone = ""; 
let currentChatPartner = null; 
let currentRoom = null;        
let chatHistory = {}; 
let isRecording = false;

const profileMap = {
    "raghav": "img/profile-1.png",
    "shivam": "img/profile-2.png",
    "pawan":  "img/profile-3.png",
    "omkar":  "img/profile-4.png",
    "rahul":  "img/profile-5.jpg",
    "nirmal": "img/profile-6.jpg"
};

// --- 2. HELPER FUNCTIONS ---

// Generate Room ID
function getRoomId(user1, user2) {
    const sortedNames = [user1.toLowerCase(), user2.toLowerCase()].sort();
    return `${sortedNames[0]}-${sortedNames[1]}`;
}

// Render Message with Features (Ticks, Audio, Image)
function renderMessage(message, type) {
    const messageDiv = document.createElement('div');
    const className = type === 'outgoing' ? 'message my-message' : 'message';
    messageDiv.className = className;
    
    // ATTACH CONTEXT MENU (Right Click)
    messageDiv.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showContextMenu(e.pageX, e.pageY, messageDiv);
    });
    
    let senderHtml = type === 'incoming' 
        ? `<div style="color: #e542a3; font-size: 12px; font-weight: bold; margin-bottom: 2px;">${message.user}</div>` 
        : '';

    let contentHtml = '';
    
    // Determine Content Type
    if (message.type === 'image') {
        contentHtml = `<img src="${message.content}" style="max-width:100%; border-radius:8px;">`;
    } else if (message.type === 'audio') {
        // Audio Bubble Visual
        contentHtml = `
            <div class="audio-msg">
                <i class="fas fa-play play-btn"></i>
                <div class="audio-wave"></div>
                <span class="duration">${message.content}</span>
            </div>`;
    } else {
        // Standard Text
        contentHtml = `<p>${message.content}</p>`;
    }

    // Ticks Logic (Only for Outgoing)
    let tickHtml = '';
    if (type === 'outgoing') {
        tickHtml = `<span class="tick" id="tick-${Date.now()}"><i class="fas fa-check-double"></i></span>`;
        
        // Simulate "Read" (Blue Ticks) after 1.5 seconds
        setTimeout(() => {
            const tick = messageDiv.querySelector('.tick');
            if(tick) tick.classList.add('blue');
        }, 1500);
    }

    messageDiv.innerHTML = `
        ${senderHtml}
        ${contentHtml}
        <div class="msg-meta">
            <span class="time">${message.time}</span>
            ${tickHtml}
        </div>
    `;
    
    messageContainer.appendChild(messageDiv);
    messageContainer.scrollTop = messageContainer.scrollHeight;
}

// --- 3. LOGIN LOGIC ---
loginBtn.addEventListener('click', () => {
    const nameInput = usernameInput.value.trim();
    if (nameInput !== "") {
        currentUser = nameInput;
        currentUserPhone = phoneInput.value.trim();

        const lowerName = nameInput.toLowerCase();
        let imgSrc = "img/myprofile.jpg"; 

        for (let key in profileMap) {
            if (lowerName.includes(key)) {
                imgSrc = profileMap[key];
                break; 
            }
        }
        myProfilePic.src = imgSrc;
        profileDisplayImg.src = imgSrc;

        // Filter chat list initially based on user
        chatItems.forEach(chat => {
            const chatUser = chat.getAttribute('data-user');
            // Logic: If the chat data-user contains the typed name (e.g. "Raghav"), hide it
            if (chatUser && chatUser.toLowerCase().includes(lowerName)) {
                chat.style.display = 'none';
                chat.classList.add('hidden-self'); // Mark as hidden self
            } else {
                chat.style.display = 'flex';
                chat.classList.remove('hidden-self');
            }
        });
        
        loginScreen.classList.add('fade-out');
    } else {
        alert("Please enter your name.");
    }
});

// --- 4. SEARCH FUNCTIONALITY (FIXED) ---
searchInput.addEventListener('keyup', function() {
    const filter = this.value.toLowerCase();
    const currentLower = currentUser.toLowerCase();

    chatItems.forEach(chat => {
        const name = chat.querySelector('h4').innerText.toLowerCase();
        const chatUserAttr = chat.getAttribute('data-user').toLowerCase();

        // FIXED LOGIC: 
        // 1. Check if this chat matches the logged-in user. If so, FORCE HIDE.
        if (chatUserAttr.includes(currentLower)) {
            chat.style.display = 'none';
        } 
        // 2. If not self, check if it matches search filter
        else if (name.includes(filter)) {
            chat.style.display = 'flex';
        } 
        // 3. No match, hide
        else {
            chat.style.display = 'none';
        }
    });
});

// --- 5. NAVIGATION LOGIC ---
function resetNav() {
    navChat.classList.remove('active');
    navStatus.classList.remove('active');
    navComm.classList.remove('active');
    
    sideChat.classList.add('hide');
    sideStatus.classList.add('hide');
    sideComm.classList.add('hide');
    sideProfile.classList.add('hide');
}

function triggerSidebarAnim(element) {
    element.style.animation = 'none';
    element.offsetHeight; 
    element.style.animation = 'slideInLeft 0.3s ease-out';
}

navChat.addEventListener('click', () => { resetNav(); navChat.classList.add('active'); sideChat.classList.remove('hide'); triggerSidebarAnim(sideChat); });
navStatus.addEventListener('click', () => { resetNav(); navStatus.classList.add('active'); sideStatus.classList.remove('hide'); triggerSidebarAnim(sideStatus); });
navComm.addEventListener('click', () => { resetNav(); navComm.classList.add('active'); sideComm.classList.remove('hide'); triggerSidebarAnim(sideComm); });

// Profile Click Logic
navProfile.addEventListener('click', () => {
    resetNav();
    sideProfile.classList.remove('hide');
    triggerSidebarAnim(sideProfile);
    
    // Populate Profile Data
    profileDisplayName.textContent = currentUser;
    if(currentUserPhone !== "") {
        profilePhoneSection.classList.remove('hide');
        profileDisplayPhone.textContent = currentUserPhone;
    } else {
        profilePhoneSection.classList.add('hide');
    }
});

// --- 6. CHAT SELECTION & LOGIC ---
chatItems.forEach(chat => {
    chat.addEventListener('click', () => {
        chatItems.forEach(c => c.style.backgroundColor = '');
        chat.style.backgroundColor = '#2a3942';
        welcomeScreen.style.display = 'none';
        
        actualChat.classList.remove('hide');
        actualChat.style.animation = 'none';
        actualChat.offsetHeight; 
        actualChat.style.animation = 'fadeIn 0.4s ease';

        const partnerName = chat.querySelector('.chat-head h4').innerText;
        const imgSrc = chat.querySelector('.img-box img').src;
        
        // Set Header
        chatHeaderName.innerHTML = `${partnerName}<br><span>Online</span>`;
        chatHeaderImg.src = imgSrc;

        currentChatPartner = chat.getAttribute('data-user'); 
        currentRoom = getRoomId(currentUser, currentChatPartner);

        socket.emit('join-room', currentRoom);

        // Load History
        messageContainer.innerHTML = ''; 
        if (chatHistory[currentRoom]) {
            chatHistory[currentRoom].forEach(msg => {
                const type = msg.user === currentUser ? 'outgoing' : 'incoming';
                renderMessage(msg, type);
            });
        }
        messageInput.focus();
    });
});

// --- 7. SENDING MESSAGES ---
function sendMessage(content, type = 'text') {
    if(!content || !currentRoom) return;
    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const messageData = {
        room: currentRoom,
        user: currentUser,
        type: type,
        content: content,
        time: currentTime
    };

    renderMessage(messageData, 'outgoing');

    if (!chatHistory[currentRoom]) chatHistory[currentRoom] = [];
    chatHistory[currentRoom].push(messageData);

    socket.emit('send-message', messageData);
}

// Text Input Handler
messageInput.addEventListener('keypress', (e) => {
    if(e.key === 'Enter') {
        sendMessage(messageInput.value, 'text');
        messageInput.value = '';
    }
});

// Typing Indicator Simulation
messageInput.addEventListener('focus', () => {
    // Simulate partner typing after 2s
    setTimeout(() => {
        const statusSpan = chatHeaderName.querySelector('span');
        if(statusSpan) {
            const originalText = statusSpan.innerText;
            statusSpan.innerText = "typing...";
            statusSpan.style.color = "#00a884";
            statusSpan.style.fontWeight = "bold";
            
            setTimeout(() => {
                statusSpan.innerText = originalText;
                statusSpan.style.color = "";
                statusSpan.style.fontWeight = "";
            }, 3000);
        }
    }, 2000);
});

// Voice Recording Logic
micBtn.addEventListener('click', () => {
    if (!isRecording) {
        isRecording = true;
        micBtn.classList.add('recording');
        messageInput.value = "Recording... (Click Mic to Send)";
        messageInput.disabled = true;
    } else {
        isRecording = false;
        micBtn.classList.remove('recording');
        messageInput.value = "";
        messageInput.disabled = false;
        sendMessage("0:07", "audio");
    }
});

// Receive Message
socket.on('receive-message', (data) => {
    if (!chatHistory[data.room]) chatHistory[data.room] = [];
    chatHistory[data.room].push(data);
    if (data.room === currentRoom) {
        renderMessage(data, 'incoming');
    }
});

// --- 8. CONTEXT MENU (Right Click) ---
function showContextMenu(x, y, targetMessage) {
    contextMenu.style.left = x + 'px';
    contextMenu.style.top = y + 'px';
    contextMenu.classList.remove('hide');

    // Context Actions
    document.getElementById('ctx-delete').onclick = () => {
        targetMessage.remove();
        contextMenu.classList.add('hide');
    };
    
    document.getElementById('ctx-reply').onclick = () => {
        const text = targetMessage.innerText.split('\n')[0]; // Simple grab
        messageInput.focus();
        messageInput.value = `Replying to: "${text.substring(0, 15)}..." `;
        contextMenu.classList.add('hide');
    };

    document.getElementById('ctx-copy').onclick = () => {
        const text = targetMessage.innerText.split('\n')[0];
        navigator.clipboard.writeText(text);
        contextMenu.classList.add('hide');
    };
}

// Close Context Menu
document.addEventListener('click', (e) => {
    if (!contextMenu.contains(e.target)) contextMenu.classList.add('hide');
});


// --- 9. ATTACHMENT & EMOJI ---
addBtn.addEventListener('click', (e) => {
    e.stopPropagation(); 
    attachmentMenu.classList.toggle('hide');
    addBtn.classList.toggle('rotate-icon');
});

btnDocument.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', function() {
    if (this.files && this.files[0]) {
        // Simulate sending a file/image
        const file = this.files[0];
        if(file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                sendMessage(e.target.result, 'image');
            };
            reader.readAsDataURL(file);
        } else {
            sendMessage(`📄 ${file.name}`, 'text'); 
        }
        
        attachmentMenu.classList.add('hide');
        addBtn.classList.remove('rotate-icon');
    }
});

document.addEventListener('click', (e) => {
    if (!attachmentMenu.contains(e.target) && e.target !== addBtn) {
        attachmentMenu.classList.add('hide');
        addBtn.classList.remove('rotate-icon');
    }
});

// Emoji Picker
const emojiList = [
    "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "🥲", "😊",
    "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰", "😘", "😗", "😙",
    "👍", "👎", "✊", "👊", "❤️", "💔", "🔥", "✨", "🎉", "💯"
];

emojiList.forEach(emoji => {
    const span = document.createElement('span');
    span.textContent = emoji;
    span.onclick = () => {
        messageInput.value += emoji;
        messageInput.focus();
    };
    emojiPicker.appendChild(span);
});

emojiBtn.addEventListener('click', (e) => {
    e.stopPropagation(); 
    emojiPicker.classList.toggle('hide');
});

document.addEventListener('click', (e) => {
    if (!emojiPicker.contains(e.target) && e.target !== emojiBtn) {
        emojiPicker.classList.add('hide');
    }
});