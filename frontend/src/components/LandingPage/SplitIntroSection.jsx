import SplitText from "../Reactbits/SplitText";

const AnimatedHeroText = ({ isDarkMode, isVisible }) => {
    return (
        <div
            className={`flex w-full pb-32 items-center justify-center min-h-screen text-center lg:px-20 xl:px-44 ${isDarkMode ? 'bg-[#0a0a0a]' : 'bg-gray-50'
                }`}
        >
            <SplitText
                text="Ever felt like using chatgpt in a groupchat?"
                className={`lowercase text-[48px] sm:text-[64px] lg:text-[72px] xl:text-[90px] font-extrabold leading-tight ${isDarkMode ? "text-gray-100" : "text-gray-900"
                    }`}
                delay={100}
                duration={2}
                ease="elastic.out"
                splitType="words"
                from={{ opacity: 0, y: 30 }}
                to={{ opacity: 1, y: 0 }}
                textAlign="center"
            />

        </div>
    );
};


export default AnimatedHeroText;
