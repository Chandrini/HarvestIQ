type Props = {

    preview: string;

};

export default function ImagePreview({

    preview,

}: Props) {

    return (

        <div className="mt-8 bg-white rounded-3xl p-6 shadow">

            <h2 className="text-xl font-bold mb-4">
                Preview
            </h2>

            <img
                src={preview}
                className="rounded-2xl max-h-[450px] mx-auto"
            />

        </div>

    );

}