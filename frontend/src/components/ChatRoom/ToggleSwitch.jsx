import { motion } from 'framer-motion';
import { memo } from 'react';

const ToggleSwitch = memo(({ isOn, onToggle, disabled = false, label, size = 'md', model }) => {
    const sizeClasses = {
        sm: {
            container: 'w-10 h-5',
            circle: 'w-4 h-4',
            translate: 'translate-x-5'
        },
        md: {
            container: 'w-12 h-6',
            circle: 'w-5 h-5',
            translate: 'translate-x-6'
        },
        lg: {
            container: 'w-14 h-7',
            circle: 'w-6 h-6',
            translate: 'translate-x-7'
        }
    };

    const currentSize = sizeClasses[size];

    return (
        <div
            className="flex items-center space-x-2">
            <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={onToggle}
                disabled={disabled}
                className={`relative inline-flex items-center ${currentSize.container} rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 ${model === "llama-4-scout" ? "focus:ring-green-500" : "focus:ring-blue-500"} disabled:opacity-50 disabled:cursor-not-allowed ${isOn
                    ? `${model === "llama-4-scout" ? "bg-green-600 dark:bg-green-500" : "bg-blue-600 dark:bg-blue-600"}`
                    : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                title={`${isOn ? 'off' : 'on'}`}
            >
                <motion.span
                    animate={{ x: isOn ? parseInt(currentSize.translate.replace('translate-x-', '')) * 4 : 2 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className={`inline-block ${currentSize.circle} bg-white rounded-full shadow-lg ring-0  ${isOn ? currentSize.translate : 'translate-x-0.5'
                        }`}
                />
            </motion.button>
            {label && (
                <span className={`hidden select-none sm:block text-sm font-medium transition-colors duration-200 ${isOn
                    ? `${model === "llama-4-scout" ? "text-green-600 dark:text-green-400" : "text-blue-600 dark:text-blue-500"}`
                    : 'text-gray-600 dark:text-gray-300'
                    }`}>
                    {label}
                </span>
            )}
        </div>
    );
});

export default ToggleSwitch;