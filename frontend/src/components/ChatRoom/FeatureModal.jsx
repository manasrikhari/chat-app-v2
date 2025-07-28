import { motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useState } from "react";

export default function FeatureModal({ isOpen, onClose }) {
    if (!isOpen) return null;
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener("resize", checkMobile);
        return () => window.removeEventListener("resize", checkMobile);
    }, []);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: "circInOut" }}
            className="lowercase fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
            <div className={`${isMobile ? "mx-4" : ""} bg-black text-white dark:bg-white dark:text-gray-900 p-6 shadow-lg w-full max-w-lg relative`}>
                <button
                    onClick={onClose}
                    className="absolute top-3 right-4 text-xl font-bold text-gray-300 hover:text-white dark:text-gray-600 dark:hover:text-gray-800"
                >
                    <X />
                </button>
                <h2 className="text-2xl font-semibold mb-4">how it works?</h2>
                <ul className="space-y-3 text-base leading-relaxed">
                    <li><strong>Dual <span className="uppercase">AI</span>  Models:</strong> Switch between <em className="capitalize">Spark</em> (chatty) and <em className="capitalize">Titan</em> (analytical) using the icon near the input box.</li>
                    <li><strong>collab Mode:</strong> Toggle the AI's responses on/off using the collab switch.</li>
                    <li><strong>Reply Smartly:</strong> {isMobile ? "Swipe right to reply other users or collab and left to reply to yourself" : "Click on the reply button or outside the message box"}</li>
                    <li><strong>Natural Conversation flow:</strong> collab understands when you reply to it or other users (even in collab mode {' :>'}).</li>
                    <li><strong>Share Rooms:</strong> Use the share button in the header to invite friends!</li>
                </ul>
                <div className="text-center mt-5">
                    <button
                        onClick={onClose}
                        className={` w-32 mx-auto  px-4 py-3  font-semibold transition-all duration-200 shadow-lg active:scale-95 focus:outline-dotted focus:ring-2  focus:offset-4 hover:shadow-xl 
                             bg-white text-black hover:bg-gray-100 focus:ring-black focus:outline-white
                             dark:bg-black dark:text-white dark:hover:bg-gray-800 dark:focus:ring-white dark:focus:outline-black
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        Got it!
                    </button>
                </div>
            </div>
        </motion.div>
    );
}
