import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircleDashed } from 'lucide-react';

const NotFoundPage = () => {
    return (
        <div className="lowercase flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-[#0a0a0a] text-center">
            <MessageCircleDashed size={80} className="text-black dark:text-white mb-4 animate-bounce" />
            <h1 class="bg-gradient-to-r text-[64px] font-bold from-green-400 to-blue-800 bg-clip-text text-transparent">404</h1>
            <h2 className="text-3xl font-bold text-black dark:text-white mb-4">Page Not Found</h2>
            <p className="dark:text-gray-400 text-gray-600 mb-4 text-lg">
                Oopsie! The page you’re looking for doesn’t exist.
            </p>
            <Link
                to="/"
                className={`px-8 py-3 text-base font-medium transition-all duration-200 transform active:scale-95 focus:outline-dotted focus:ring-2  focus:offset-4 dark:bg-white dark:text-black dark:hover:bg-gray-100 dark:focus:ring-black dark:focus:outline-white bg-black text-white hover:bg-gray-800 focus:ring-black focus:outline-white
                    }`}
            >
                Get started
                <ArrowRight size={16} className="inline ml-2" />
            </Link>
        </div>
    );
};

export default NotFoundPage;
