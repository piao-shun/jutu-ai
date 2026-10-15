let recognition = null;
let isListening = false;

export function isSpeechSupported() {
  return typeof window !== 'undefined' &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function startListening(onResult, onEnd, onError) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    onError?.('浏览器不支持语音输入');
    return;
  }

  if (isListening) {
    stopListening();
    return;
  }

  recognition = new SR();
  recognition.lang = 'zh-CN';
  recognition.continuous = false;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    onResult(transcript, event.results[event.results.length - 1].isFinal);
  };

  recognition.onerror = (e) => {
    isListening = false;
    onError?.(e.error === 'no-speech' ? '没有检测到语音' : `语音识别错误: ${e.error}`);
  };

  recognition.onend = () => {
    isListening = false;
    onEnd?.();
  };

  recognition.start();
  isListening = true;
}

export function stopListening() {
  if (recognition && isListening) {
    recognition.stop();
    isListening = false;
  }
}

export function getIsListening() {
  return isListening;
}