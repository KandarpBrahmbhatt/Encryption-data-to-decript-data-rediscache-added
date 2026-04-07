export const encrypt = (req,resp)=>{
    const {data}= req.body

    if(!data){
        return resp.status(400).json({message:"Data is required"})
    }

    const encryptedData = encryptData(data);
    resp.json({encrypted:encryptedData})
}