import { useEffect } from "react";
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

const Toast = ({ message, isVisible, onClose }) => {
    useEffect(() => {
        if (isVisible) {
            const timer = setTimeout(onClose, 2000);
            return () => clearTimeout(timer);
        }
    }, [isVisible, onClose]);

    if (!isVisible) return null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="right-4 bottom-4 z-50 fixed flex items-center space-x-2 bg-green-600 shadow-lg px-4 py-2 rounded-lg text-white"
        >
            <Check size={16} />
            <span className="font-medium text-sm">{message}</span>
        </motion.div>
    );
};

export default Toast;