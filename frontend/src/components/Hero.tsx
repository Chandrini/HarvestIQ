import { motion } from "framer-motion";

export default function Hero() {

return(

<motion.section

initial={{opacity:0,y:80}}

animate={{opacity:1,y:0}}

transition={{

duration:0.8,

ease:"easeOut"

}}

className="min-h-[55vh] flex flex-col justify-center items-center text-center"
>

<h1 className="text-7xl font-bold tracking-tight text-gray-900">

Good Morning

</h1>

<p className="mt-6 text-2xl text-gray-500">

How can I help your farm today?

</p>

</motion.section>

)

}