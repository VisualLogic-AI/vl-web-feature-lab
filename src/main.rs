//! Portable runner for the nodes used by the published VL graph.
use serde_json::{json, Value};
use std::{
    env,
    error::Error,
    fs,
    io::{BufRead, BufReader, Write},
    path::PathBuf,
    process::{Command, Stdio},
};

type Result<T> = std::result::Result<T, Box<dyn Error>>;
fn run() -> Result<()> {
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let args: Vec<_> = env::args().skip(1).collect();
    if args.len() != 2 {
        return Err("Usage: cargo run -- URL 'feature'  (or --receipts path.json)".into());
    }
    let input = if args[0] == "--receipts" {
        serde_json::from_str(&fs::read_to_string(&args[1])?)?
    } else {
        json!({"skill":"reverse-engineer-anything","url":args[0],"feature":args[1],"receipts":{}})
    };
    let graph: Value = serde_json::from_slice(&fs::read(root.join("main.workflow.json"))?)?;
    let steps = graph["steps"].as_array().ok_or("missing steps")?;
    let mut id = steps[0]["id"].as_str().ok_or("missing entry")?;
    let mut facts = Value::Null;
    let mut result = Value::Null;
    let mut trace = Vec::new();
    let mut browser = None;
    let mut pipe = None;
    let mut reader = None;
    for _ in 0..=steps.len() {
        let s = steps.iter().find(|s| s["id"] == id).ok_or("invalid edge")?;
        trace.push(id);
        if id.starts_with("Stop_") {
            println!(
                "{}",
                serde_json::to_string_pretty(
                    &json!({"input":input,"trace":trace,"result":result,"facts":facts})
                )?
            );
            break;
        }
        let next = if id.starts_with("Branch_") {
            s["cases"]
                .as_array()
                .ok_or("missing cases")?
                .iter()
                .find(|c| {
                    c[0].as_str()
                        .and_then(|v| v.strip_prefix("=skill == "))
                        .and_then(|v| serde_json::from_str::<String>(v).ok())
                        .is_some_and(|v| input["skill"] == v)
                })
                .map(|c| &c[1])
                .unwrap_or(&s["default"])
        } else if id.starts_with("Service_") {
            if browser.is_none() {
                let mut child = Command::new("node")
                    .arg(root.join("browser/adapter.cjs"))
                    .stdin(Stdio::piped())
                    .stdout(Stdio::piped())
                    .spawn()?;
                pipe = child.stdin.take();
                reader = child.stdout.take().map(BufReader::new);
                browser = Some(child);
            }
            let request = json!({"service":s["serviceId"],"url":input["url"],"feature":input["feature"],"previous":facts});
            let writer = pipe.as_mut().ok_or("adapter stdin closed")?;
            writeln!(writer, "{request}")?;
            writer.flush()?;
            let mut line = String::new();
            reader
                .as_mut()
                .ok_or("adapter stdout closed")?
                .read_line(&mut line)?;
            let answer: Value = serde_json::from_str(&line)?;
            if let Some(error) = answer["error"].as_str() {
                return Err(error.into());
            }
            facts = answer.get("data").ok_or("missing adapter result")?.clone();
            &s["next"]
        } else if id.starts_with("Check_") {
            let cond = s["condition"].as_str().ok_or("missing condition")?;
            let field = cond
                .split_whitespace()
                .next()
                .and_then(|x| x.split_once('.'))
                .ok_or("invalid field")?
                .1;
            let variable = if cond.starts_with("=$facts.") {
                "$facts"
            } else {
                "receipts"
            };
            if cond != format!("={variable}.{field} != null && {variable}.{field} != \"\"") {
                return Err("unsupported condition".into());
            }
            let source = if variable == "$facts" {
                &facts
            } else {
                &input["receipts"]
            };
            if source.get(field).is_some_and(|v| !v.is_null() && v != "") {
                &s["if_true"]
            } else {
                &s["if_false"]
            }
        } else if id.starts_with("Set_") && s["target"] == "$result" {
            result = s["value"].clone();
            &s["next"]
        } else {
            return Err(format!("unsupported node {id}").into());
        };
        id = next.as_str().ok_or("missing edge")?;
    }
    drop(pipe);
    if let Some(mut child) = browser {
        child.wait()?;
    }
    if result.is_null() {
        return Err("graph did not terminate".into());
    }
    Ok(())
}
fn main() {
    if let Err(err) = run() {
        eprintln!("{err}");
        std::process::exit(1);
    }
}
