import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import RouteCard from "../../../components/home/RouteCard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faShieldHalved, faCheckDouble, faHeadset } from "@fortawesome/free-solid-svg-icons";
import { Link, useNavigate } from "react-router-dom";
import { fetchPopularRoutesWithCounts } from "../../../services/dataService";

function PopularRoutes() {
    const navigate = useNavigate();

    const fallbackRoutes = [
        { from: "Delhi", to: "Mumbai", fromCode: "NDLS", toCode: "BCT", count: 2 },
        { from: "Delhi", to: "Kolkata", fromCode: "NDLS", toCode: "HWH", count: 1 },
        { from: "Bangalore", to: "Chennai", fromCode: "SBC", toCode: "MAS", count: 2 },
        { from: "Mumbai", to: "Pune", fromCode: "CSTM", toCode: "PUNE", count: 2 },
    ];

    const [routes, setRoutes] = useState(fallbackRoutes);

    // Fetch routes and sync counts against actual trains data.
    useEffect(() => {
        let isMounted = true;

        const loadPopularRoutes = async () => {
            const syncedRoutes = await fetchPopularRoutesWithCounts(fallbackRoutes);

            if (isMounted) {
                setRoutes(syncedRoutes);
            }
        };

        loadPopularRoutes();

        return () => {
            isMounted = false;
        };
    }, []);

    const features = [
        { icon: faShieldHalved, title: "Secure Booking", desc: "Your data is safe with us" },
        { icon: faCheckDouble, title: "Instant Confirmation", desc: "Get confirmed tickets instantly" },
        { icon: faHeadset, title: "24/7 Support", desc: "We're here to help you" },
    ];

    const sectionVariants = {
        hidden: { opacity: 0, y: 24 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.6,
                ease: "easeOut",
                staggerChildren: 0.1,
            },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 16 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.45, ease: "easeOut" },
        },
    };

    const handleRouteClick = (route) => {
        const params = new URLSearchParams();
        params.set("from", route.fromCode || route.from);
        params.set("to", route.toCode || route.to);
        navigate(`/trains?${params.toString()}`);
    };

    return (
        <motion.section
            className="w-full max-w-6xl mx-auto px-4 min-[700px]:px-6 md:px-8 py-10 md:py-16 relative z-10 mt-56 min-[700px]:mt-0"
            variants={sectionVariants}
            initial="hidden"
            animate="visible"
        >
            
            <motion.div className="flex items-center justify-between mb-4 md:mb-6" variants={itemVariants}>
                <h2 className="text-white text-lg md:text-2xl font-bold">Popular Routes</h2>
                <Link to="/trains" className="text-[#5b44ea] text-xs min-[700px]:text-sm font-semibold hover:text-white transition-colors shrink-0">
                    View All
                </Link>
            </motion.div>

            <motion.div className="grid grid-cols-1 min-[700px]:grid-cols-2 lg:grid-cols-3 min-[1100px]:grid-cols-4 gap-3 md:gap-4 xl:gap-5 mb-10 md:mb-16" variants={itemVariants}>
                {routes.map((route) => (
                    <motion.div key={`${route.from}-${route.to}`} variants={itemVariants}>
                        <RouteCard
                            from={route.from}
                            to={route.to}
                            count={route.count}
                            onClick={() => handleRouteClick(route)}
                        />
                    </motion.div>
                ))}
            </motion.div>

            <motion.div className="hidden md:grid md:grid-cols-2 min-[1100px]:grid-cols-3 gap-5 lg:gap-8" variants={itemVariants}>
                {features.map((feat, idx) => (
                    <motion.div key={idx} className="flex items-center space-x-4" variants={itemVariants}>
                        <div className="w-12 h-12 shrink-0 rounded-xl bg-[#131b2b] flex items-center justify-center border border-[#1e2a3a]">
                            <FontAwesomeIcon icon={feat.icon} className="text-[#5b44ea] text-lg" />
                        </div>
                        <div className="flex flex-col">
                            <h3 className="text-white font-semibold text-sm">{feat.title}</h3>
                            <p className="text-gray-400 text-xs mt-1">{feat.desc}</p>
                        </div>
                    </motion.div>
                ))}
            </motion.div>

        </motion.section>
    );
}

export default PopularRoutes;