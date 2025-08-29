// 全局变量
let currentQuestions = [];
let currentQuestionIndex = 0;
let imageMapping = {};
let isAnswerVisible = false;
let isMobileApp = false;

// 检测是否在移动应用环境中
function detectMobileApp() {
    isMobileApp = window.cordova !== undefined || window.PhoneGap !== undefined || window.phonegap !== undefined;
    console.log('Mobile app environment detected:', isMobileApp);
}

// DOM 元素
const elements = {
    loading: document.getElementById('loading'),
    error: document.getElementById('error'),
    questionContent: document.getElementById('questionContent'),
    examType: document.getElementById('examType'),
    questionJump: document.getElementById('questionJump'),
    jumpBtn: document.getElementById('jumpBtn'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    retryBtn: document.getElementById('retryBtn'),
    questionCounter: document.getElementById('questionCounter'),
    questionId: document.getElementById('questionId'),
    questionImg: document.getElementById('questionImg'),
    noImagePlaceholder: document.getElementById('noImagePlaceholder'),
    toggleAnswer: document.getElementById('toggleAnswer'),
    correctAnswer: document.getElementById('correctAnswer')
};

// 移动端文件加载函数
function loadFileForMobile(filename) {
    return new Promise((resolve, reject) => {
        if (!isMobileApp) {
            // 浏览器环境，使用fetch
            fetch(filename)
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }
                    return response.text();
                })
                .then(resolve)
                .catch(reject);
            return;
        }

        // Cordova环境，从data目录加载
        window.resolveLocalFileSystemURL(cordova.file.applicationDirectory + 'www/data/' + filename, 
            function(fileEntry) {
                fileEntry.file(function(file) {
                    const reader = new FileReader();
                    reader.onloadend = function() {
                        resolve(this.result);
                    };
                    reader.onerror = function() {
                        reject(new Error('文件读取失败: ' + filename));
                    };
                    reader.readAsText(file);
                });
            }, 
            function(error) {
                reject(new Error('文件不存在: ' + filename));
            }
        );
    });
}

// CSV 解析函数
function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = parseCSVLine(lines[0]);
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        if (values.length >= headers.length) {
            const row = {};
            headers.forEach((header, index) => {
                row[header] = values[index] || '';
            });
            data.push(row);
        } else {
            console.warn(`第 ${i + 1} 行数据字段不完整:`, lines[i]);
        }
    }
    
    return data;
}

// 解析CSV行，处理包含逗号的字段
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    let i = 0;
    
    while (i < line.length) {
        const char = line[i];
        
        if (char === '"') {
            if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
                // 处理双引号转义
                current += '"';
                i += 2;
            } else {
                // 切换引号状态
                inQuotes = !inQuotes;
                i++;
            }
        } else if (char === ',' && !inQuotes) {
            // 字段分隔符
            result.push(current.trim());
            current = '';
            i++;
        } else {
            current += char;
            i++;
        }
    }
    
    // 添加最后一个字段
    result.push(current.trim());
    
    return result;
}

// 加载图片映射
async function loadImageMapping() {
    try {
        const csvText = await loadFileForMobile('images.csv');
        const data = parseCSV(csvText);
        
        imageMapping = {};
        data.forEach(row => {
            if (row.J && row.ImagePath) {
                // 移动端图片路径调整
                const imagePath = isMobileApp ? 'images/' + row.ImagePath : row.ImagePath;
                imageMapping[row.J] = imagePath;
            }
        });
        
        console.log('图片映射加载完成:', Object.keys(imageMapping).length, '个映射');
    } catch (error) {
        console.warn('图片映射加载失败:', error.message);
        imageMapping = {};
        
        if (!isMobileApp) {
            showImageLoadingWarning();
        }
    }
}

// 加载题库数据
async function loadQuestions(examType = 'full') {
    try {
        showLoading();
        
        const filename = examType === 'full' ? 'full.csv' : `${examType}.csv`;
        const csvText = await loadFileForMobile(filename);
        const data = parseCSV(csvText);
        
        // 过滤掉无效数据
        currentQuestions = data.filter(row => row.J && row.Q && row.T);
        
        if (currentQuestions.length === 0) {
            throw new Error('没有找到有效的题目数据');
        }
        
        currentQuestionIndex = 0;
        updateNavigationButtons();
        displayCurrentQuestion();
        hideLoading();
        
        console.log(`加载完成: ${currentQuestions.length} 道题目`);
        
    } catch (error) {
        console.error('加载题库失败:', error);
        
        let errorMessage = error.message;
        if (!isMobileApp && error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
            errorMessage = '无法加载文件。请使用HTTP服务器访问此页面，或检查文件是否存在。';
        }
        
        showError(errorMessage);
    }
}

// 显示当前题目
function displayCurrentQuestion() {
    if (currentQuestions.length === 0) return;
    
    const question = currentQuestions[currentQuestionIndex];
    
    // 更新题目计数
    elements.questionCounter.textContent = `第 ${currentQuestionIndex + 1} 题 / 共 ${currentQuestions.length} 题`;
    elements.questionId.textContent = question.J || '';
    
    // 更新题目元信息
    const chapterInfo = document.querySelector('.chapter-info');
    const categoryInfo = document.querySelector('.category-info');
    chapterInfo.textContent = question.P || '';
    categoryInfo.textContent = question.I || '';
    
    // 更新题目内容
    document.querySelector('.question-title').textContent = question.Q || '';
    document.querySelector('.question-body').textContent = ''; // 如果有额外内容可以在这里显示
    
    // 更新选项
    document.getElementById('optionA').textContent = question.A || '';
    document.getElementById('optionB').textContent = question.B || '';
    document.getElementById('optionC').textContent = question.C || '';
    document.getElementById('optionD').textContent = question.D || '';
    
    // 更新正确答案
    elements.correctAnswer.textContent = question.T || '';
    
    // 处理图片
    displayQuestionImage(question.J);
    
    // 重置答案显示状态
    hideAnswer();
    
    // 更新跳转输入框的最大值
    elements.questionJump.max = currentQuestions.length;
    elements.questionJump.value = currentQuestionIndex + 1;
}

// 显示题目图片
function displayQuestionImage(questionId) {
    if (!questionId || !imageMapping[questionId]) {
        // 没有图片，显示占位符
        elements.questionImg.style.display = 'none';
        elements.noImagePlaceholder.style.display = 'block';
        return;
    }
    
    const imagePath = imageMapping[questionId];
    elements.questionImg.src = imagePath;
    elements.questionImg.style.display = 'block';
    elements.noImagePlaceholder.style.display = 'none';
    
    // 处理图片加载失败
    elements.questionImg.onerror = function() {
        console.warn('图片加载失败:', imagePath);
        elements.questionImg.style.display = 'none';
        elements.noImagePlaceholder.style.display = 'block';
    };
}

// 显示/隐藏加载状态
function showLoading() {
    elements.loading.style.display = 'block';
    elements.error.style.display = 'none';
    elements.questionContent.style.display = 'none';
}

function hideLoading() {
    elements.loading.style.display = 'none';
    elements.questionContent.style.display = 'block';
}

// 显示错误信息
function showError(message) {
    elements.loading.style.display = 'none';
    elements.questionContent.style.display = 'none';
    elements.error.style.display = 'block';
    
    const errorMessage = document.querySelector('.error-message');
    if (errorMessage) {
        errorMessage.textContent = message;
    }
}

// 显示图片加载警告
function showImageLoadingWarning() {
    const warningDiv = document.createElement('div');
    warningDiv.className = 'warning-message';
    warningDiv.style.cssText = `
        background: #fff3cd;
        border: 1px solid #ffeaa7;
        color: #856404;
        padding: 10px;
        margin: 10px 0;
        border-radius: 4px;
        font-size: 14px;
    `;
    warningDiv.innerHTML = `
        <strong>提示：</strong>图片可能无法正常显示。
        建议使用 <code>run.bat</code> 或 <code>node_run.bat</code> 启动HTTP服务器访问。
    `;
    
    const container = document.querySelector('.container');
    if (container) {
        container.insertBefore(warningDiv, container.firstChild);
    }
}

// 导航功能
function goToPreviousQuestion() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        displayCurrentQuestion();
        updateNavigationButtons();
    }
}

function goToNextQuestion() {
    if (currentQuestionIndex < currentQuestions.length - 1) {
        currentQuestionIndex++;
        displayCurrentQuestion();
        updateNavigationButtons();
    }
}

function jumpToQuestion() {
    const jumpValue = parseInt(elements.questionJump.value);
    if (jumpValue >= 1 && jumpValue <= currentQuestions.length) {
        currentQuestionIndex = jumpValue - 1;
        displayCurrentQuestion();
        updateNavigationButtons();
    }
}

function updateNavigationButtons() {
    elements.prevBtn.disabled = currentQuestionIndex === 0;
    elements.nextBtn.disabled = currentQuestionIndex === currentQuestions.length - 1;
}

// 答案显示/隐藏
function toggleAnswer() {
    if (isAnswerVisible) {
        hideAnswer();
    } else {
        showAnswer();
    }
}

function showAnswer() {
    elements.correctAnswer.style.display = 'block';
    elements.toggleAnswer.textContent = '隐藏答案';
    isAnswerVisible = true;
}

function hideAnswer() {
    elements.correctAnswer.style.display = 'none';
    elements.toggleAnswer.textContent = '显示答案';
    isAnswerVisible = false;
}

// 键盘事件处理
function handleKeyPress(event) {
    switch(event.key) {
        case 'ArrowLeft':
            event.preventDefault();
            goToPreviousQuestion();
            break;
        case 'ArrowRight':
            event.preventDefault();
            goToNextQuestion();
            break;
        case ' ':
            event.preventDefault();
            toggleAnswer();
            break;
    }
}

// 事件监听器
function setupEventListeners() {
    // 题库选择
    elements.examType.addEventListener('change', (e) => {
        loadQuestions(e.target.value);
    });
    
    // 导航按钮
    elements.prevBtn.addEventListener('click', goToPreviousQuestion);
    elements.nextBtn.addEventListener('click', goToNextQuestion);
    elements.jumpBtn.addEventListener('click', jumpToQuestion);
    
    // 跳转输入框回车
    elements.questionJump.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            jumpToQuestion();
        }
    });
    
    // 答案切换
    elements.toggleAnswer.addEventListener('click', toggleAnswer);
    
    // 重试按钮
    elements.retryBtn.addEventListener('click', () => {
        const examType = elements.examType.value;
        loadQuestions(examType);
    });
    
    // 键盘快捷键
    document.addEventListener('keydown', handleKeyPress);
}

// 初始化
function initialize() {
    detectMobileApp();
    setupEventListeners();
    
    // 等待Cordova就绪（如果在移动应用中）
    if (isMobileApp) {
        document.addEventListener('deviceready', async () => {
            console.log('Cordova device ready');
            await loadImageMapping();
            await loadQuestions();
        }, false);
    } else {
        // 浏览器环境，直接初始化
        window.addEventListener('load', async () => {
            await loadImageMapping();
            await loadQuestions();
        });
    }
}

// 启动应用
initialize();