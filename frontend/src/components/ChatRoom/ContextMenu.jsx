import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Copy } from "lucide-react";

const ContextMenu = ({ isOpen, position, onClose, onCopy, onShare }) => {
    const menuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.1 }}
            className="z-50 fixed bg-white dark:bg-gray-800 shadow-lg py-1 border border-gray-200 dark:border-gray-700 rounded-lg min-w-[120px]"
            style={{
                left: position.x,
                top: position.y,
            }}
        >
            <button
                onClick={onCopy}
                className="flex items-center space-x-2 hover:bg-gray-100 dark:hover:bg-gray-700 px-3 py-2 w-full text-gray-700 dark:text-gray-300 text-sm text-left"
            >
                <Copy size={14} />
                <span>Copy</span>
            </button>
        </motion.div>
    );
};

export default ContextMenu;