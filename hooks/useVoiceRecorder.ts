import { useState, useEffect } from 'react';

const useVoiceRecorder = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [audioUrl, setAudioUrl] = useState('');
    const [mediaRecorder, setMediaRecorder] = useState(null);

    useEffect(() => {
        const initMediaRecorder = async () => {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            recorder.ondataavailable = (event) => {
                const url = URL.createObjectURL(event.data);
                setAudioUrl(url);
            };
            setMediaRecorder(recorder);
        };
        initMediaRecorder();
    }, []);

    const startRecording = () => {
        if (mediaRecorder) {
            mediaRecorder.start();
            setIsRecording(true);
        }
    };

    const stopRecording = () => {
        if (mediaRecorder) {
            mediaRecorder.stop();
            setIsRecording(false);
        }
    };

    return { isRecording, audioUrl, startRecording, stopRecording };
};

export default useVoiceRecorder;