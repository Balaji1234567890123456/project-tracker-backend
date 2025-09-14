const express=require("express")
const app=express()
app.use(express.json())
const mysql=require("mysql")
const bcrypt=require("bcrypt")
const jwt=require("jsonwebtoken")
const cors=require("cors")
app.use(cors())
const db=mysql.createConnection({
    host:"localhost",
    user:"root",
    password:"",
    database:"project_tracker"
})
app.listen(3005,(err)=>{
    if (err){
        console.error(err)
    }
    else{
        console.log("Successfully Runs")
    }
})
db.connect((err)=>{
    if (err){
        console.error(err)
    }
    else{
        console.log("Successfully Connected")
    }
})
const Authentication=(req,res,next)=>{
    const token=req.headers["authorization"]
    const jwtToken=token.split(" ")[1]
    if (token){
        if (jwtToken){
            jwt.verify(jwtToken,"MYTOKEN",(err,payLoad)=>{
                if (err){
                    return res.send(err)
                }
                else{
                    req.userId=payLoad.id,
                    req.email=payLoad.email,
                    req.role=payLoad.role
                    next()
                }
            })
        }
        else{
            return res.send("Token is not valid")
        }
    }
    else{
        return res.send("Token is not should be empty")
    }

}
app.post("/user/registration",async(req,res)=>{
    const {userName,email,password,role}=req.body
    const hashedPassword=await bcrypt.hash(password,10)
    const query=`insert into \`users-table\`
    (user_name,email,password,role)
    values(?,?,?,?)`
    db.query(query,[userName,email,hashedPassword,role],(err,result)=>{
        if (err){
            return res.send(err)
        }
        else{
            return res.send("Successfully Inserted")
        }
    })
})
app.post("/user/login",(req,res)=>{
    const {password,email}=req.body
    const query=`select *
    from \`users-table\`
    where email=?`
    db.query(query,[email],async(err,result)=>{
        if (err){
            return res.send(err)
        }
        if (result.length===0){
            return res.send("Not Found Email")
        }
        const hashedPassword=await bcrypt.compare(password,result[0].password)
        if (hashedPassword){
            const payLoad={email:result[0].email,id:result[0].user_id,role:result[0].role}
            const jwtToken=jwt.sign(payLoad,"MYTOKEN",{expiresIn:"24hrs"})

            return res.send({msg:"SuccessfullY Fetched",jwtToken,result})
        }
        return res.send("Email Or Password Not Matched")
        
    })
})
app.get("/users",(req,res)=>{
    const query=`select *
    from \`users-table\`
    where role="Member";`
    db.query(query,(err,result)=>{
        if (err){
            return res.send(err)
        }
        else{
            return res.send(result)
        }
    })
})
app.post("/add/projects",(req,res)=>{
    const {projectTitle,projectStatus}=req.body
    const query=`insert into project
    (project_title,project_status)
    values(?,?)`
    db.query(query,[projectTitle,projectStatus],(err,result)=>{
        if (err){
            return res.send(err)
        }
        else{
            return res.send("Succesfully Created")
        }
    })
})
app.get("/projects",(req,res)=>{
    const query=`select *
    from project`
    db.query(query,(err,result)=>{
        if (err){
            return res.send(err)
        }
        else{
            return res.send(result)
        }
    })
})
app.post("/assign/projects",(req,res)=>{
    const {projectId,assignments,dueDate}=req.body
    let currentDate=new Date()
    currentDate=currentDate.toISOString().split("T")[0]
    const values=assignments.map(each=>
    [projectId,each.userId,each.role,currentDate,dueDate]
    )
    const query=`insert into project_assignment
    (project_id,user_id,role,assigned_date,due_date)
    values ?`
    db.query(query,[values],(err,result)=>{
        if (err){
            return res.send(err)
        }
        else{
            return res.send("Successfully Assigned")
        }
    })
})
app.get("/get/user",Authentication,(req,res)=>{
    const {userId}=req
    const query=`select *
    from \`users-table\`
    where user_id=? and role="Member"`

    
    db.query(query,[userId],(err,result)=>{
        if (err){
            return res.send(err)
        }
        else{
            return res.send(result)

        }
    })
})
app.get("/get/tasks",Authentication,(req,res)=>{
    const {userId}=req
    const query=`select *
    from project_assignment inner join project on project_assignment.project_id=project.project_id
    where user_id=?`
    db.query(query,[userId],(err,result)=>{
        if (err){
            return res.send(err)
        }
        else{
            return res.send(result)
        }
    })
})
app.put("/update/project/:id",(req,res)=>{
    let updatedBody=req.body
    const {id}=req.params
    let a=""
    let values=[]
    if (updatedBody.projectTitle){
        a+=`project_title=?,`
        values.push(updatedBody.projectTitle)
    }
    if (updatedBody.projectStatus){
        a+=`project_status=?`
        values.push(updatedBody.projectStatus)

    }
    const query=`update project
    set ${a}
    where project_id=?`
    db.query(query,[...values,id],(err,result)=>{
        if (err){
            return res.send(err)
        }
        else{
            return res.send("Successfully Updated")
        }
    })
})
app.get("/get/project/:id",(req,res)=>{
    const {id}=req.params
    const query=`select *
    from project
    where project_id=?`
    db.query(query,[id],(err,result)=>{
        if (err){
            return res.send(err)
        }
        else{
            return res.send(result)
        }
    })
})
app.delete("/delete/task/:id",(req,res)=>{
    const {id}=req.params
    const query=`delete from project
    where project_id=?
    `
    db.query(query,[id],(err,result)=>{
        if (err){
            return res.send(err)
        }
        else{
            return res.send("Deleted Successfully")
        }
    })

})