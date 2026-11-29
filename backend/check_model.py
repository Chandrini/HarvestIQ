import tensorflow as tf

MODEL_PATH = "app/models/model.tflite"

interpreter = tf.lite.Interpreter(model_path=MODEL_PATH)
interpreter.allocate_tensors()

print("=== INPUT DETAILS ===")
print(interpreter.get_input_details())

print("\n=== OUTPUT DETAILS ===")
print(interpreter.get_output_details())