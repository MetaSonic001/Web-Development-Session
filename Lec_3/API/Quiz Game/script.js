// DOM Elements
const welcomeScreen = document.getElementById('welcome-screen');
const loadingScreen = document.getElementById('loading-screen');
const quizScreen = document.getElementById('quiz-screen');
const resultsScreen = document.getElementById('results-screen');

const categorySelect = document.getElementById('category');
const difficultySelect = document.getElementById('difficulty');
const questionsCountSelect = document.getElementById('questions');
const startBtn = document.getElementById('start-btn');

const currentCategorySpan = document.getElementById('current-category');
const currentDifficultySpan = document.getElementById('current-difficulty');
const currentQuestionSpan = document.getElementById('current-question');
const totalQuestionsSpan = document.getElementById('total-questions');
const progressFill = document.getElementById('progress-fill');
const timeLeftSpan = document.getElementById('time-left');
const questionText = document.getElementById('question-text');
const answersContainer = document.getElementById('answers-container');

const scorePercentageSpan = document.getElementById('score-percentage');
const correctAnswersSpan = document.getElementById('correct-answers');
const resultsTotalQuestionsSpan = document.getElementById('results-total-questions');
const highestStreakSpan = document.getElementById('highest-streak');
const averageTimeSpan = document.getElementById('average-time');
const reviewBtn = document.getElementById('review-btn');
const newQuizBtn = document.getElementById('new-quiz-btn');
const answerReview = document.getElementById('answer-review');
const reviewContainer = document.getElementById('review-container');

// Quiz state
let quiz = {
    questions: [],
    currentQuestionIndex: 0,
    correctAnswers: 0,
    userAnswers: [],
    answeredQuestions: 0,
    timePerQuestion: [],
    currentStreak: 0,
    highestStreak: 0,
    timerInterval: null,
    timeLeft: 20,
    maxTime: 20
};

// Event Listeners
startBtn.addEventListener('click', startQuiz);
reviewBtn.addEventListener('click', toggleReviewAnswers);
newQuizBtn.addEventListener('click', resetQuiz);

// Functions
async function startQuiz() {
    // Show loading screen
    showScreen(loadingScreen);
    
    // Get quiz settings
    const category = categorySelect.value;
    const difficulty = difficultySelect.value;
    const amount = questionsCountSelect.value;
    
    try {
        // Fetch questions from API
        const questions = await fetchQuizQuestions(amount, category, difficulty);
        
        if (questions && questions.length > 0) {
            // Initialize quiz state
            quiz.questions = questions;
            quiz.currentQuestionIndex = 0;
            quiz.correctAnswers = 0;
            quiz.userAnswers = [];
            quiz.answeredQuestions = 0;
            quiz.timePerQuestion = [];
            quiz.currentStreak = 0;
            quiz.highestStreak = 0;
            
            // Update UI
            currentCategorySpan.textContent = getCategoryName(category);
            currentDifficultySpan.textContent = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
            totalQuestionsSpan.textContent = questions.length;
            resultsTotalQuestionsSpan.textContent = questions.length;
            
            // Display first question
            displayQuestion();
            showScreen(quizScreen);
        } else {
            // Handle error
            alert('Failed to load quiz questions. Please try again.');
            showScreen(welcomeScreen);
        }
    } catch (error) {
        console.error('Error starting quiz:', error);
        alert('Failed to load quiz questions. Please try again.');
        showScreen(welcomeScreen);
    }
}

async function fetchQuizQuestions(amount, category, difficulty) {
    try {
        const response = await fetch(`https://opentdb.com/api.php?amount=${amount}&category=${category}&difficulty=${difficulty}&type=multiple`);
        const data = await response.json();
        
        if (data.response_code === 0) {
            return data.results;
        } else {
            throw new Error('Failed to fetch questions');
        }
    } catch (error) {
        console.error('Error fetching quiz questions:', error);
        throw error;
    }
}

function displayQuestion() {
    const currentQuestion = quiz.questions[quiz.currentQuestionIndex];
    
    // Update question number and progress bar
    currentQuestionSpan.textContent = quiz.currentQuestionIndex + 1;
    const progressPercentage = ((quiz.currentQuestionIndex) / quiz.questions.length) * 100;
    progressFill.style.width = `${progressPercentage}%`;
    
    // Display question text
    questionText.innerHTML = decodeHTML(currentQuestion.question);
    
    // Clear previous answers
    answersContainer.innerHTML = '';
    
    // Combine correct and incorrect answers
    const answers = [...currentQuestion.incorrect_answers, currentQuestion.correct_answer];
    
    // Shuffle answers
    const shuffledAnswers = shuffleArray(answers);
    
    // Create and append answer options
    shuffledAnswers.forEach((answer, index) => {
        const answerDiv = document.createElement('div');
        answerDiv.className = 'answer-option';
        answerDiv.innerHTML = decodeHTML(answer);
        answerDiv.dataset.answer = answer;
        answerDiv.addEventListener('click', () => selectAnswer(answer));
        answersContainer.appendChild(answerDiv);
    });
    
    // Reset and start timer
    resetTimer();
    startTimer();
}

function selectAnswer(selectedAnswer) {
    if (quiz.timerInterval) {
        clearInterval(quiz.timerInterval);
    }
    
    const currentQuestion = quiz.questions[quiz.currentQuestionIndex];
    const isCorrect = selectedAnswer === currentQuestion.correct_answer;
    const timeTaken = quiz.maxTime - quiz.timeLeft;
    
    // Store answer and time
    quiz.userAnswers.push({
        question: currentQuestion.question,
        selectedAnswer,
        correctAnswer: currentQuestion.correct_answer,
        isCorrect,
        timeTaken
    });
    
    quiz.timePerQuestion.push(timeTaken);
    quiz.answeredQuestions++;
    
    // Update UI to show correct/wrong answer
    const answerDivs = document.querySelectorAll('.answer-option');
    answerDivs.forEach(div => {
        const answer = div.dataset.answer;
        
        if (answer === selectedAnswer) {
            div.classList.add('selected');
            div.classList.add(isCorrect ? 'correct' : 'wrong');
        } else if (answer === currentQuestion.correct_answer) {
            div.classList.add('correct');
        }
        
        // Disable further selections
        div.removeEventListener('click', () => selectAnswer(answer));
        div.style.cursor = 'default';
    });
    
    // Update score and streak
    if (isCorrect) {
        quiz.correctAnswers++;
        quiz.currentStreak++;
        if (quiz.currentStreak > quiz.highestStreak) {
            quiz.highestStreak = quiz.currentStreak;
        }
    } else {
        quiz.currentStreak = 0;
    }
    
    // Move to next question after delay
    setTimeout(() => {
        if (quiz.currentQuestionIndex < quiz.questions.length - 1) {
            quiz.currentQuestionIndex++;
            displayQuestion();
        } else {
            showResults();
        }
    }, 1500);
}

function startTimer() {
    quiz.timeLeft = quiz.maxTime;
    timeLeftSpan.textContent = quiz.timeLeft;
    
    quiz.timerInterval = setInterval(() => {
        quiz.timeLeft--;
        timeLeftSpan.textContent = quiz.timeLeft;
        
        if (quiz.timeLeft <= 5) {
            timeLeftSpan.style.color = '#f44336';
        } else {
            timeLeftSpan.style.color = '';
        }
        
        if (quiz.timeLeft <= 0) {
            clearInterval(quiz.timerInterval);
            // Auto-select a random answer or mark as timed out
            const answerDivs = document.querySelectorAll('.answer-option');
            const randomIndex = Math.floor(Math.random() * answerDivs.length);
            const randomAnswer = answerDivs[randomIndex].dataset.answer;
            selectAnswer(randomAnswer);
        }
    }, 1000);
}

function resetTimer() {
    if (quiz.timerInterval) {
        clearInterval(quiz.timerInterval);
    }
    quiz.timeLeft = quiz.maxTime;
    timeLeftSpan.textContent = quiz.timeLeft;
    timeLeftSpan.style.color = '';
}

function showResults() {
    // Calculate score percentage
    const scorePercentage = Math.round((quiz.correctAnswers / quiz.questions.length) * 100);
    
    // Calculate average time per question
    const totalTime = quiz.timePerQuestion.reduce((acc, time) => acc + time, 0);
    const averageTime = Math.round(totalTime / quiz.answeredQuestions);
    
    // Update UI
    scorePercentageSpan.textContent = `${scorePercentage}%`;
    correctAnswersSpan.textContent = quiz.correctAnswers;
    highestStreakSpan.textContent = quiz.highestStreak;
    averageTimeSpan.textContent = averageTime;
    
    // Generate review content
    generateReviewContent();
    
    // Show results screen
    showScreen(resultsScreen);
}

function generateReviewContent() {
    reviewContainer.innerHTML = '';
    
    quiz.userAnswers.forEach((item, index) => {
        const reviewItem = document.createElement('div');
        reviewItem.className = 'review-item';
        
        reviewItem.innerHTML = `
            <div class="review-question">${index + 1}. ${decodeHTML(item.question)}</div>
            <div class="review-answers">
                <p class="review-answer user-answer">
                    <i class="fas ${item.isCorrect ? 'fa-check-circle' : 'fa-times-circle'}" 
                       style="color: ${item.isCorrect ? '#4caf50' : '#f44336'};"></i>
                    Your answer: ${decodeHTML(item.selectedAnswer)}
                </p>
                ${!item.isCorrect ? `<p class="review-answer correct-answer">
                    <i class="fas fa-check-circle" style="color: #4caf50;"></i>
                    Correct answer: ${decodeHTML(item.correctAnswer)}
                </p>` : ''}
                <p class="review-time">Time taken: ${item.timeTaken} seconds</p>
            </div>
        `;
        
        reviewContainer.appendChild(reviewItem);
    });
}

function toggleReviewAnswers() {
    answerReview.classList.toggle('hidden');
    reviewBtn.textContent = answerReview.classList.contains('hidden') ? 'Review Answers' : 'Hide Review';
}

function resetQuiz() {
    // Reset quiz state
    quiz = {
        questions: [],
        currentQuestionIndex: 0,
        correctAnswers: 0,
        userAnswers: [],
        answeredQuestions: 0,
        timePerQuestion: [],
        currentStreak: 0,
        highestStreak: 0,
        timerInterval: null,
        timeLeft: 20,
        maxTime: 20
    };
    
    // Reset UI elements
    answerReview.classList.add('hidden');
    reviewBtn.textContent = 'Review Answers';
    
    // Show welcome screen
    showScreen(welcomeScreen);
}

function showScreen(screenToShow) {
    // Hide all screens
    welcomeScreen.classList.remove('active');
    loadingScreen.classList.remove('active');
    quizScreen.classList.remove('active');
    resultsScreen.classList.remove('active');
    
    // Show specified screen
    screenToShow.classList.add('active');
}

// Helper functions
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function decodeHTML(html) {
    const txt = document.createElement('textarea');
    txt.innerHTML = html;
    return txt.value;
}

function getCategoryName(categoryId) {
    const categories = {
        '9': 'General Knowledge',
        '17': 'Science & Nature',
        '21': 'Sports',
        '23': 'History',
        '18': 'Computers'
    };
    return categories[categoryId] || 'Unknown Category';
}