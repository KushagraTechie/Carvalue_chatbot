const chatBox = document.getElementById("chatBox");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const statusText = document.getElementById("status");

let answers = {};
let step = 0;
let appOptions = {};
let awaitingRestartAnswer = false;

const questions = [
  {
    key: "Brand",
    text: "Great! Which brand is your car?",
    options: []
  },
  {
    key: "Year",
    text: "Perfect. What year was it manufactured?",
    options: ["2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012", "2010 or older"]
  },
  {
    key: "Fuel_Type",
    text: "Great choice! What fuel type does it use?",
    options: ["Petrol", "Diesel", "CNG", "LPG", "Electric"]
  },
  {
    key: "Transmission",
    text: "Nice. Manual or Automatic?",
    options: ["Manual", "Automatic"]
  },
  {
    key: "Owner_Type",
    text: "Understood. Which ownership is this?",
    options: ["First Owner", "Second Owner", "Third Owner", "Fourth+ Owner"]
  },
  {
    key: "Kilometers_Driven",
    text: "Noted. Approximately how many kilometres has it been driven?",
    options: ["Under 20,000 km", "20,000 - 50,000 km", "50,000 - 1,00,000 km", "1,00,000 - 2,00,000 km", "Over 2,00,000 km"]
  },
  {
    key: "Engine",
    text: "Thanks. What is the engine displacement in CC? For example: 1200, 1500, 2000",
    options: []
  },
  {
    key: "Power",
    text: "Good to know. What is the engine power in BHP? For example: 80, 100, 150",
    options: []
  },
  {
    key: "Mileage",
    text: "Excellent. What is the mileage in km/l? For example: 18, 21, 25",
    options: []
  },
  {
    key: "Location",
    text: "Almost there! Which city is the car located in?",
    options: ["Mumbai", "Delhi", "Bangalore", "Chennai", "Hyderabad", "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Kochi", "Coimbatore"]
  },
  {
    key: "Seats",
    text: "Last one. How many seats does it have?",
    options: ["2", "4", "5", "6", "7", "8", "9", "10"]
  }
];

function scrollBottom() {
  chatBox.scrollTop = chatBox.scrollHeight;
}

function addBotMessage(text) {
  const row = document.createElement("div");
  row.className = "bot-row";
  row.innerHTML = `
    <div class="avatar">CV</div>
    <div class="bot-message">${text}</div>
  `;
  chatBox.appendChild(row);
  scrollBottom();
}

function addUserMessage(text) {
  const row = document.createElement("div");
  row.className = "user-row";
  row.innerHTML = `<div class="user-message">${text}</div>`;
  chatBox.appendChild(row);
  scrollBottom();
}

function addOptions(options) {
  if (!options.length) return;

  const box = document.createElement("div");
  box.className = "options";

  options.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option-btn";
    button.textContent = option;
    button.onclick = () => handleAnswer(option);
    box.appendChild(button);
  });

  chatBox.appendChild(box);
  scrollBottom();
}

function askQuestion() {
  if (step >= questions.length) {
    getPrediction();
    return;
  }

  const question = questions[step];
  addBotMessage(question.text);
  addOptions(question.options);
  userInput.placeholder = question.options.length ? "Choose an option or type your answer..." : "Type your answer...";
}

function resetConversation() {
  answers = {};
  step = 0;
  awaitingRestartAnswer = false;
}

function askRestartQuestion() {
  awaitingRestartAnswer = true;
  addBotMessage("Do you want to check the resale value of another car?");
  addOptions(["Yes", "No"]);
  userInput.placeholder = "Type Yes or No...";
}

function findMatchingBrand(inputBrand) {
  const brands = appOptions.brands || [];
  const normalizedInput = inputBrand.trim().toLowerCase();

  return brands.find((brand) => brand.toLowerCase() === normalizedInput) || null;
}

function handleAnswer(answer) {
  if (awaitingRestartAnswer) {
    const normalizedAnswer = answer.trim().toLowerCase();

    addUserMessage(answer);

    if (normalizedAnswer === "yes") {
      resetConversation();
      setTimeout(askQuestion, 350);
      return;
    }

    if (normalizedAnswer === "no") {
      awaitingRestartAnswer = false;
      addBotMessage("Thank you for using CarValue AI.");
      userInput.placeholder = "Conversation ended.";
      return;
    }

    addBotMessage("Please answer with Yes or No.");
    setTimeout(askRestartQuestion, 350);
    return;
  }

  const question = questions[step];

  if (question.key === "Brand") {
    const matchedBrand = findMatchingBrand(answer);

    if (!matchedBrand) {
      addUserMessage(answer);
      addBotMessage("The spelling is wrong or this brand does not exist in our list. Please enter the brand name again.");
      setTimeout(askQuestion, 350);
      return;
    }

    answer = matchedBrand;
  }

  answers[question.key] = answer;
  addUserMessage(answer);
  step++;
  setTimeout(askQuestion, 350);
}

async function getPrediction() {
  addBotMessage("Based on everything you've shared, here's my estimate for your car:");

  try {
    const response = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(answers)
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Prediction failed");
    }

    addBotMessage(`
      <div class="result-card">
        <p>Estimated market value</p>
        <div class="price">${data.formatted_price}</div>
        <p>Confidence range: ${data.range}</p>
        <p>${answers.Brand} - ${answers.Year} - ${answers.Fuel_Type} - ${answers.Transmission}</p>
        <p>${answers.Owner_Type} - ${answers.Location} - ${answers.Seats} seats</p>
        <p>Model confidence</p>
        <strong>${data.confidence}</strong>
      </div>
    `);
    setTimeout(askRestartQuestion, 350);
  } catch (error) {
    addBotMessage(`Prediction failed: ${error.message}. Please check your Flask terminal.`);
  }
}

chatForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const value = userInput.value.trim();
  if (!value) return;

  userInput.value = "";
  handleAnswer(value);
});

async function startChat() {
  try {
    const response = await fetch("/options");
    appOptions = await response.json();

    if (Array.isArray(appOptions.brands)) {
      questions[0].options = appOptions.brands;
    }

    if (appOptions.best_model_name && appOptions.r2_score) {
      statusText.textContent = `Online - ${appOptions.best_model_name} R2=${appOptions.r2_score}`;
    }

    setTimeout(askQuestion, 500);
  } catch (error) {
    statusText.textContent = "Offline - Model options not loaded";
  }
}

startChat();
