import banner from "../../../assets/banner.png";
import bannerMobile from "../../../assets/bannerMobile.png";
import SearchForm from "../../../components/home/SearchForm";
import { motion } from "framer-motion";

function Banner() {
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.2,
                delayChildren: 0.3
            }
        }
    }; 

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.8, ease: "easeOut" }
        }
    };

    return (
        <div className="w-full relative bg-[#09111e] pb-40 min-[700px]:pb-8 min-[1100px]:pb-56">
            <motion.img 
                src={bannerMobile} 
                alt="Banner Background" 
                className="w-full h-auto object-cover object-top md:hidden [-webkit-mask-image:linear-gradient(to_bottom,black_76%,transparent_100%)] mask-[linear-gradient(to_bottom,black_76%,transparent_100%)]"
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
            />
            
            <motion.img 
                src={banner} 
                alt="Banner Background" 
                className="w-full h-auto object-cover object-top hidden md:block [-webkit-mask-image:linear-gradient(to_bottom,black_78%,transparent_100%)] mask-[linear-gradient(to_bottom,black_78%,transparent_100%)]"
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1, ease: "easeOut" }}
            />

            <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-36 min-[700px]:h-44 min-[1100px]:h-48 bg-linear-to-b from-transparent via-[#09111e]/60 to-[#09111e]"></div>

            <motion.div 
                className="absolute inset-0 flex flex-col justify-start px-4 min-[700px]:px-6 md:px-10 lg:px-16 min-[1100px]:px-24 pt-6 md:pt-10 min-[1100px]:pt-8 xl:pt-10 pb-0 min-[700px]:relative min-[700px]:inset-auto min-[700px]:pb-8 min-[1100px]:absolute min-[1100px]:top-20 min-[1100px]:left-0 min-[1100px]:right-0 min-[1100px]:bottom-0 min-[1100px]:pb-0"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
            >

                <motion.div 
                    className="hidden md:flex flex-col text-left w-full md:max-w-2xl"
                    variants={itemVariants}
                >
                    <motion.h1 
                        className="text-2xl md:text-5xl lg:text-6xl font-bold leading-tight tracking-tight"
                        variants={itemVariants}
                    >
                        <span className="text-white">Book Trains.</span>
                        <br />
                        <span className="bg-linear-to-r from-[#e8f5e9] from-35% to-[#5b9178] bg-clip-text text-transparent inline-block pb-1 md:pb-2">
                            Travel Easy.
                        </span>
                    </motion.h1>

                    <motion.p 
                        className="mt-2 md:mt-3 text-sm md:text-xl text-gray-100 font-normal max-w-sm md:max-w-xl"
                        variants={itemVariants}
                    >
                        Search, compare and book your train tickets in just a few clicks.
                    </motion.p>
                </motion.div>

                <motion.div 
                    className="mt-33 min-[700px]:mt-8 md:mt-10 min-[1100px]:mt-8 w-full min-[700px]:max-w-3xl min-[1100px]:max-w-5xl flex justify-center mx-auto"
                    variants={itemVariants}
                >
                    <div className="w-full">
                        <SearchForm />
                    </div>
                </motion.div>
                
            </motion.div>
        </div>
    );
}

export default Banner;