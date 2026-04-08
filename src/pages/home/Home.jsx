import Banner from "./sections/Banner";
import PopularRoutes from "./sections/PopularRoutes";
import { motion } from "framer-motion";

function Home(){
    const sectionVariants = {
        hidden: { opacity: 0, y: 36 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.7, ease: "easeOut" },
        },
    };

    return(
        <>
            <motion.section
                className="w-full"
                variants={sectionVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: false, amount: 0.12 }}
            >
                <Banner />
            </motion.section>

            <motion.section
                className="w-full"
                variants={sectionVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: false, amount: 0.18 }}
            >
                <PopularRoutes />
            </motion.section>
        </>
    );
}

export default Home;