# ════════════════════════════════════════════════════════════════
# 02_finetune_colab.py
# Pi-Mathematics CBC Academy — Fine-tune your own AI model
#
# HOW TO USE:
# 1. Go to colab.research.google.com
# 2. Create a new notebook
# 3. Runtime → Change runtime type → T4 GPU (free)
# 4. Upload pi_math_training_data.jsonl to Colab files
# 5. Paste this entire file into a code cell and run
#
# WHAT THIS DOES:
# - Downloads Phi-3.5-mini (3.8B param model, best for maths)
# - Fine-tunes it on your Uganda CBC Q&A data using QLoRA
# - Saves a tiny LoRA adapter (~80MB) that IS your trained model
# - The adapter is what you upload to Supabase Storage
#
# TIME: ~1.5–2 hours on free Colab T4 GPU
# COST: FREE (Google Colab free tier)
# ════════════════════════════════════════════════════════════════

# ── Cell 1: Install dependencies ──────────────────────────────────────────
# Run this cell first, then restart runtime when prompted
# %%
import subprocess
subprocess.run(["pip", "install", "-q",
    "unsloth",              # Fast QLoRA fine-tuning
    "xformers",             # Memory-efficient attention
    "trl",                  # Transformer Reinforcement Learning (SFTTrainer)
    "datasets",             # HuggingFace datasets
    "accelerate",           # Multi-GPU / mixed precision
    "bitsandbytes",         # 4-bit quantization
], check=True)
print("✅ Dependencies installed. RESTART RUNTIME now (Runtime → Restart session)")


# ── Cell 2: Load model and configure LoRA ──────────────────────────────────
# %%
from unsloth import FastLanguageModel
import torch

MAX_SEQ_LEN = 2048      # Max tokens per training example
DTYPE       = None      # Auto-detect (float16 for T4)
LOAD_IN_4BIT = True     # 4-bit quantization — fits in free GPU

# Load Phi-3.5-mini — best small model for mathematical reasoning
# Alternatives: "unsloth/Llama-3.2-1B-Instruct" (smaller, faster)
#               "unsloth/gemma-2-2b-it" (good instruction following)
MODEL_NAME = "unsloth/Phi-3.5-mini-instruct"

print(f"Loading {MODEL_NAME}...")
model, tokenizer = FastLanguageModel.from_pretrained(
    model_name=MODEL_NAME,
    max_seq_length=MAX_SEQ_LEN,
    dtype=DTYPE,
    load_in_4bit=LOAD_IN_4BIT,
)

# Apply LoRA — only trains a tiny fraction of weights (~0.5%)
# This is why the final file is small (~80MB) not 7GB
model = FastLanguageModel.get_peft_model(
    model,
    r=16,                               # LoRA rank (higher = more capacity, more memory)
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj",
                    "gate_proj", "up_proj", "down_proj"],
    lora_alpha=16,
    lora_dropout=0.05,
    bias="none",
    use_gradient_checkpointing="unsloth",   # Saves huge amounts of GPU memory
    random_state=42,
)

print("✅ Model loaded with LoRA adapters ready")
print(f"   Trainable parameters: {sum(p.numel() for p in model.parameters() if p.requires_grad):,}")
print(f"   Total parameters:     {sum(p.numel() for p in model.parameters()):,}")


# ── Cell 3: Prepare training data ─────────────────────────────────────────
# %%
from datasets import load_dataset

# The system prompt that defines who this model IS
ALUGA_SYSTEM_PROMPT = """You are Aluga 2.0, a Uganda CBC mathematics tutor for Pi-Mathematics CBC Academy.

You teach O-Level (S1-S4) and A-Level (S5-S6) following the NCDC syllabus.

Always:
- Show every step of working — UACE/UCE marks are awarded for method
- State which topic/rule you are applying
- Verify answers by substitution
- Use simple language for Ugandan secondary students
- Be encouraging and build confidence
- Box or clearly state the final answer"""

def format_sample(sample):
    """Format each Q&A pair into the Phi-3 chat template."""
    return {
        "text": f"""<|system|>
{ALUGA_SYSTEM_PROMPT}<|end|>
<|user|>
{sample['input']}<|end|>
<|assistant|>
{sample['output']}<|end|>"""
    }

# Load your training data
print("Loading training data...")
dataset = load_dataset("json", data_files="pi_math_training_data.jsonl", split="train")
print(f"  Loaded {len(dataset)} training examples")

# Format all samples
dataset = dataset.map(format_sample, remove_columns=dataset.column_names)

# Split: 90% train, 10% validation
split = dataset.train_test_split(test_size=0.1, seed=42)
train_ds = split["train"]
eval_ds  = split["test"]

print(f"  Training:   {len(train_ds)} examples")
print(f"  Validation: {len(eval_ds)} examples")
print(f"\nSample training example:")
print(train_ds[0]["text"][:400], "...")


# ── Cell 4: Train ──────────────────────────────────────────────────────────
# %%
from trl import SFTTrainer
from transformers import TrainingArguments

OUTPUT_DIR = "./pi_math_model"

trainer = SFTTrainer(
    model=model,
    tokenizer=tokenizer,
    train_dataset=train_ds,
    eval_dataset=eval_ds,
    dataset_text_field="text",
    max_seq_length=MAX_SEQ_LEN,
    dataset_num_proc=2,
    args=TrainingArguments(
        output_dir=OUTPUT_DIR,
        num_train_epochs=3,                 # 3 passes through all your data
        per_device_train_batch_size=2,      # 2 examples at once (T4 memory limit)
        gradient_accumulation_steps=4,      # Effective batch = 2×4 = 8
        learning_rate=2e-4,
        fp16=not torch.cuda.is_bf16_supported(),
        bf16=torch.cuda.is_bf16_supported(),
        logging_steps=20,
        evaluation_strategy="steps",
        eval_steps=100,
        save_strategy="steps",
        save_steps=200,
        warmup_ratio=0.05,
        lr_scheduler_type="cosine",
        optim="adamw_8bit",                 # Memory-efficient optimizer
        weight_decay=0.01,
        report_to="none",                   # Disable wandb
        load_best_model_at_end=True,
    ),
)

print("Starting fine-tuning...")
print("This will take approximately 1.5–2 hours on the free T4 GPU.")
print("Do NOT close Colab during training!\n")

trainer_stats = trainer.train()

print(f"""
Training complete!
  Total steps:    {trainer_stats.global_step}
  Final loss:     {trainer_stats.training_loss:.4f}
  Time taken:     {trainer_stats.metrics['train_runtime']/60:.1f} minutes
""")


# ── Cell 5: Test your model before saving ─────────────────────────────────
# %%
FastLanguageModel.for_inference(model)     # Switch to fast inference mode

test_questions = [
    "Differentiate y = sin²(3x) from first principles.",
    "Solve the quadratic equation 2x² - 5x - 3 = 0 by factorisation.",
    "Find the value of log₂32 + log₂8.",
]

print("Testing your trained model:\n")
for q in test_questions:
    inputs = tokenizer([f"""<|system|>
{ALUGA_SYSTEM_PROMPT}<|end|>
<|user|>
{q}<|end|>
<|assistant|>
"""], return_tensors="pt").to("cuda")

    outputs = model.generate(
        **inputs,
        max_new_tokens=512,
        temperature=0.3,
        do_sample=True,
        pad_token_id=tokenizer.eos_token_id,
    )
    answer = tokenizer.decode(outputs[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True)
    print(f"Q: {q}")
    print(f"A: {answer[:400]}")
    print("-" * 60)


# ── Cell 6: Save LoRA adapter (this is your trained model) ─────────────────
# %%
ADAPTER_SAVE_PATH = "./pi_math_lora_adapter"

# Save only the LoRA adapter — ~80MB total
model.save_pretrained(ADAPTER_SAVE_PATH)
tokenizer.save_pretrained(ADAPTER_SAVE_PATH)

# Also save in GGUF format for Ollama (quantized, even smaller)
model.save_pretrained_gguf(
    ADAPTER_SAVE_PATH + "_gguf",
    tokenizer,
    quantization_method="q4_k_m",     # 4-bit quantization — best quality/size ratio
)

print(f"""
✅ Your model is saved!

Adapter files (upload these to Supabase Storage):
  {ADAPTER_SAVE_PATH}/
    adapter_config.json     (model configuration)
    adapter_model.bin       (the trained weights ~80MB)
    tokenizer files

GGUF file (use this with Ollama):
  {ADAPTER_SAVE_PATH}_gguf/
    model-q4_k_m.gguf       (quantized model, ~2.5GB)

NEXT STEPS:
1. Download the _gguf folder from Colab (Files → Download)
2. Run 03_store_in_supabase.py on your computer
3. Run 04_serve_with_ollama.py on your server
""")

# Download from Colab:
from google.colab import files
import shutil, os

# Zip the adapter for download
shutil.make_archive("pi_math_lora_adapter", "zip", ADAPTER_SAVE_PATH)
files.download("pi_math_lora_adapter.zip")
print("Downloading adapter zip...")
